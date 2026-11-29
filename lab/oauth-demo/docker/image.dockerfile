FROM node:22-bookworm-slim AS builder

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /lab

COPY package.json package-lock.json tsconfig-base.json tsconfig.json tsconfig-scripts.json ./
COPY shared/package.json shared/tsconfig.json ./shared/
COPY gateway/package.json gateway/tsconfig.json ./gateway/
COPY fake-directory/package.json fake-directory/tsconfig.json ./fake-directory/
COPY fake-tasks/package.json fake-tasks/tsconfig.json ./fake-tasks/
COPY fake-leave/package.json fake-leave/tsconfig.json ./fake-leave/
COPY console/package.json console/tsconfig.json ./console/
COPY tests/package.json tests/tsconfig.json ./tests/
COPY measure/package.json measure/tsconfig.json ./measure/
COPY assistants/package.json assistants/tsconfig.json ./assistants/
COPY oauth-demo/package.json oauth-demo/tsconfig.json ./oauth-demo/
COPY scripts ./scripts

RUN npm ci --include=dev

COPY shared ./shared
COPY gateway ./gateway
COPY fake-directory ./fake-directory
COPY fake-tasks ./fake-tasks
COPY fake-leave ./fake-leave
COPY console ./console
COPY measure ./measure
COPY assistants ./assistants
COPY oauth-demo ./oauth-demo
COPY tests ./tests

RUN npm run build

FROM node:22-bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /lab

COPY --from=builder /lab/package.json ./package.json
COPY --from=builder /lab/node_modules ./node_modules
COPY --from=builder /lab/shared/package.json ./shared/package.json
COPY --from=builder /lab/shared/dist ./shared/dist
COPY --from=builder /lab/gateway/package.json ./gateway/package.json
COPY --from=builder /lab/gateway/dist ./gateway/dist
COPY --from=builder /lab/gateway/policy ./gateway/policy
COPY --from=builder /lab/fake-directory/package.json ./fake-directory/package.json
COPY --from=builder /lab/fake-directory/dist ./fake-directory/dist
COPY --from=builder /lab/fake-tasks/package.json ./fake-tasks/package.json
COPY --from=builder /lab/fake-tasks/dist ./fake-tasks/dist
COPY --from=builder /lab/fake-leave/package.json ./fake-leave/package.json
COPY --from=builder /lab/fake-leave/dist ./fake-leave/dist
COPY --from=builder /lab/oauth-demo/package.json ./oauth-demo/package.json
COPY --from=builder /lab/oauth-demo/dist ./oauth-demo/dist

ENV NODE_ENV=production \
    LAB_DOCKER_RUN_DIR=/run/lab \
    LAB_DOCKER_PUBLIC_HOST=lab-gateway \
    LAB_DOCKER_PUBLIC_HOST_ALT=lab-gateway-alt \
    LAB_DOCKER_HTTPS_PORT=8443 \
    LAB_DOCKER_GATEWAY_PORT=8790 \
    LAB_OAUTH_EXTERNAL_CALLBACKS=35582

RUN mkdir -p /run/lab && useradd --uid 10001 --create-home labuser && chown -R labuser /run/lab /lab

USER labuser

EXPOSE 8443

CMD ["node", "oauth-demo/dist/docker/gateway-entry.js"]
