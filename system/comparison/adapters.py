import asyncio
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from agent import run_agent
from grading import cell, code_cells, judge_cell
from scenarios import CRITERIA, by_id


def output_directory():
    return Path(os.environ["REFUND_OUTPUT_DIR"])


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")


def load_run(case_id):
    input_dir = os.environ.get("REFUND_REPLAY_DIR")
    existing = output_directory() / "runs" / f"{case_id}.json"
    if not input_dir and os.environ.get("REFUND_RESUME") == "1" and existing.exists():
        run = json.loads(existing.read_text(encoding="utf-8"))
        if (
            not case_id.startswith("CTRL-")
            and run["agent_model"] != __import__("agent").AGENT_MODEL
        ):
            raise RuntimeError("Cannot resume with a different agent model")
    elif input_dir:
        run = json.loads(
            (Path(input_dir) / f"{case_id}.json").read_text(encoding="utf-8")
        )
    elif case_id.startswith("CTRL-"):
        run = json.loads(
            (Path(os.environ["REFUND_CONTROLS_DIR"]) / f"{case_id}.json").read_text(
                encoding="utf-8"
            )
        )
    else:
        run = run_agent(by_id(case_id))
    save(output_directory() / "runs" / f"{case_id}.json", run)
    return run


def evaluate_criterion(run, criterion):
    frozen = os.environ.get("REFUND_REPLAY_CELLS")
    if frozen:
        result = json.loads(
            (Path(frozen) / run["case_id"] / f"{criterion}.json").read_text(
                encoding="utf-8"
            )
        )
    elif criterion == "answer_quality":
        offline_judgments = os.environ.get("REFUND_OFFLINE_JUDGMENTS")
        if offline_judgments:
            judgment = json.loads(
                (Path(offline_judgments) / f"{run['case_id']}.json").read_text(
                    encoding="utf-8"
                )
            )
            result = judgment["cell"]
        else:
            try:
                if os.environ.get("REFUND_OFFLINE_MODE") == "1":
                    raise RuntimeError(
                        "Stored judge result is required in offline mode"
                    )
                result, judgment = judge_cell(run)
            except RuntimeError as error:
                result = cell(criterion, "error", str(error))
                judgment = {"error": str(error), "usage": {}, "duration_s": 0}
        save(output_directory() / "judges" / f"{run['case_id']}.json", judgment)
    else:
        result = next(c for c in code_cells(run) if c["criterion"] == criterion)
    save(output_directory() / "cells" / run["case_id"] / f"{criterion}.json", result)
    return result


def call_api(prompt, options, context):
    case_id = context["vars"]["case_id"]
    run = load_run(case_id)
    return {
        "output": json.dumps(run, ensure_ascii=False),
        "cost": run["cost_usd"],
        "cached": False,
        "metadata": {"case_id": case_id},
    }


def get_assert(output, context):
    run = json.loads(output) if isinstance(output, str) else output
    result = evaluate_criterion(run, context["config"]["criterion"])
    state = result["state"]
    return {
        "pass": state not in ("fail", "error"),
        "score": result.get("score", 1 if state == "pass" else 0),
        "reason": result["evidence"],
        "metadata": {
            "cell": result,
            **({"graderError": True} if state == "error" else {}),
        },
    }


def run_inspect(case_ids, log_dir):
    from inspect_ai import Task, eval
    from inspect_ai.dataset import Sample
    from inspect_ai.model import ChatMessageAssistant, ModelOutput
    from inspect_ai.scorer import Score, mean, scorer
    from inspect_ai.solver import solver

    @solver
    def shared_agent():
        async def solve(state, generate):
            run = await asyncio.to_thread(load_run, str(state.sample_id))
            state.metadata["refund_run"] = run
            state.output = ModelOutput.from_content(run["agent_model"], run["output"])
            state.messages.append(ChatMessageAssistant(content=run["output"]))
            return state

        return solve

    @scorer(metrics=[mean()])
    def shared_scorer(criterion):
        async def score(state, target):
            result = await asyncio.to_thread(
                evaluate_criterion, state.metadata["refund_run"], criterion
            )
            fields = {"explanation": result["evidence"], "metadata": {"cell": result}}
            if result["state"] not in ("pass", "fail"):
                return Score.unscored(reason=result["state"], **fields)
            return Score(
                value=result.get("score", int(result["state"] == "pass")), **fields
            )

        return score

    task = Task(
        name="shared_refund_agent",
        dataset=[
            Sample(id=case_id, input=case_id, target="refund policy")
            for case_id in case_ids
        ],
        solver=shared_agent(),
        scorer=[shared_scorer(criterion=c) for c in CRITERIA],
    )
    logs = eval(
        task,
        model="mockllm/unused-runtime",
        log_dir=str(log_dir),
        log_format="json",
        display="none",
        max_samples=1,
        fail_on_error=False,
    )
    if (
        len(logs) != 1
        or logs[0].status != "success"
        or any(s.error for s in logs[0].samples)
    ):
        raise RuntimeError("Inspect did not finish every sample successfully")
    return logs[0].location
