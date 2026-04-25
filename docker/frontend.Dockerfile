FROM node:22 AS build

ARG APP_NAME
WORKDIR /workspace
COPY . .
RUN npm ci
RUN npm --workspace ${APP_NAME} run build

FROM nginx:1.27-alpine

COPY docker/nginx-spa.conf /etc/nginx/conf.d/default.conf
ARG APP_PATH
COPY --from=build /workspace/apps/${APP_PATH}/dist /usr/share/nginx/html
EXPOSE 80

