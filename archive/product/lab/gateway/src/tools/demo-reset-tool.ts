import { z } from 'zod';
import { GameAdapter } from '../adapters/index.js';
import { refuse } from '../call.js';
import type { GatewayDatabase } from '../database.js';
import { resetRulesFile, RULE_IDS } from '../policy/index.js';
import type { RegisteredTool, ToolResult } from './types.js';

export interface DemoResetToolOptions {
  readonly db: GatewayDatabase;
  readonly rulesPath: string;
}

const resetDemoInputSchema = z.strictObject({});

export function createDemoResetTools(options: DemoResetToolOptions): readonly RegisteredTool[] {
  const clearDemoTables = options.db.transaction(() => {
    options.db.prepare('DELETE FROM confirmations').run();
    options.db.prepare('DELETE FROM proposal_items').run();
    options.db.prepare('DELETE FROM write_commands').run();
    options.db.prepare('DELETE FROM proposals').run();
    options.db.prepare('DELETE FROM declarations').run();
  });

  const resetDemo: RegisteredTool = {
    name: 'reset_demo',
    description:
      'Đặt lại dữ liệu bản thử game Rồng Lửa (6 phiếu hôm nay, khoản đã phát, hàng chờ duyệt và giới hạn cổng về mặc định dưới 50 kim cương) mà vẫn giữ nguyên phiên đăng nhập OAuth và sổ lịch sử. Chỉ dùng đúng 1 lần ở đầu Bước 1 khi bắt đầu một lượt đóng gói mới.',
    kind: 'propose',
    inputSchema: resetDemoInputSchema,
    visibility: { resource: 'compensation', requiredRoles: ['shift_lead'] },
    async run(context): Promise<ToolResult> {
      const { actor, adapters, policy } = context;

      if (context.demoQuickLogin !== true) {
        return refuse(
          'NOT_PERMITTED',
          'DEMO.RESET_DISABLED',
          'Đặt lại bản thử chỉ bật trong chế độ thử nhanh (LAB_DEMO_QUICK_LOGIN=1).',
        );
      }

      if (actor.identity.scope === 'read_only') {
        return refuse('NOT_PERMITTED', RULE_IDS.scopeReadOnly, 'Khoá chỉ đọc không được đặt lại dữ liệu bản thử.');
      }

      if (!actor.rolesFor('compensation').includes('shift_lead')) {
        return refuse(
          'NOT_PERMITTED',
          'DEMO.RESET_ROLE_REQUIRED',
          'Chỉ trưởng ca (shift_lead) mới được đặt lại dữ liệu bản thử.',
        );
      }

      const compRead = policy.readScope(actor.rolesFor('compensation'), 'compensation');
      if (compRead.effect !== 'allow') {
        return compRead.reasonCode === 'POLICY_UNAVAILABLE'
          ? refuse('POLICY_UNAVAILABLE', compRead.ruleId)
          : {
              ...refuse(
                'NOT_PERMITTED',
                compRead.ruleId,
                'Bộ luật quyền chưa cho vai của bạn truy cập cấu hình bồi thường game.',
              ),
              policyVersion: compRead.policyVersion,
            };
      }

      const gameAdapter = adapters.find((candidate): candidate is GameAdapter => candidate instanceof GameAdapter);
      if (gameAdapter === undefined) {
        return refuse('GATEWAY_UNAVAILABLE', 'SYSTEM.game', 'Cổng chưa nối hệ thống game giả để đặt lại bản thử.');
      }

      await gameAdapter.resetDemo();
      clearDemoTables();
      const restored = resetRulesFile(options.rulesPath);

      return {
        status: 200,
        text: 'Đã đặt lại dữ liệu bản thử game Rồng Lửa về trạng thái ban đầu: 6 phiếu hôm nay sạch, giới hạn cổng về mặc định dưới 50 kim cương tự phát (từ 50 trở lên chờ trưởng ca duyệt), hàng chờ duyệt trống; phiên đăng nhập và kết nối bot vẫn giữ nguyên.',
        reasonCode: null,
        outcome: 'ok',
        objectId: null,
        ruleId: 'DEMO.RESET',
        policyVersion: restored.version,
      };
    },
  };

  return [resetDemo];
}
