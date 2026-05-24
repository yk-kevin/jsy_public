# 本地启动与 SQL 操作手册

本手册用于从仓库根目录启动 TCP ERP 本地环境，并说明如何连接 MySQL、执行 SQL、添加正式数据库迁移。

## 1. 前置要求

- Docker Desktop 已启动。
- Java 21 可用。
- Maven 3.9.x 可用。
- Node.js/npm 可用。也可以让 Docker Compose 中的 `tcp-erp-admin` 容器执行前端依赖安装和 dev server。

确认工具版本：

```bash
java -version
mvn -version
node -v
npm -v
docker version
docker compose version
```

## 2. 本地端口与账号

| 服务 | 地址 / 端口 | 说明 |
|---|---|---|
| 管理端前端 | `http://localhost:5173` | 本地固定入口 |
| core API | `http://localhost:8081` | `/actuator/health` 可检查健康状态 |
| quote API | `http://localhost:8082` | `/actuator/health` 可检查健康状态 |
| production API | `http://localhost:8083` | `/actuator/health` 可检查健康状态 |
| delivery-finance API | `http://localhost:8084` | `/actuator/health` 可检查健康状态 |
| platform API | `http://localhost:8085` | `/actuator/health` 可检查健康状态 |
| MySQL | `localhost:3306` | 数据库 `tcp_erp` |
| MinIO API | `http://localhost:9000` | 文件存储 API |
| MinIO Console | `http://localhost:9001` | 账号 `minioadmin` / `minioadmin` |

本地数据库账号：

| 用户 | 密码 | 用途 |
|---|---|---|
| `tcp` | `tcp` | 应用连接用户 |
| `root` | `root` | 本地维护用户 |

系统初始登录账号：

| 登录 ID | 密码 |
|---|---|
| `admin` | `admin` |

## 3. 首次构建

后端容器运行的是已经打包好的 jar 文件，所以首次启动前必须先生成 `services/*/target/*.jar`。

```bash
mvn -q -DskipTests package
```

如果要同时验证构建和测试：

```bash
mvn test
npm --workspace apps/tcp-erp-admin run build
npm --workspace apps/tcp-erp-admin test -- --run
```

## 4. 启动全套本地环境

推荐后台启动：

```bash
docker compose -f docker/docker-compose.local.yml up -d
```

查看容器状态：

```bash
docker compose -f docker/docker-compose.local.yml ps
```

查看日志：

```bash
docker compose -f docker/docker-compose.local.yml logs -f tcp-erp-admin
docker compose -f docker/docker-compose.local.yml logs -f tcp-platform-api
```

打开前端：

```text
http://localhost:5173
```

## 5. 健康检查

```bash
curl -f http://localhost:8081/actuator/health
curl -f http://localhost:8082/actuator/health
curl -f http://localhost:8083/actuator/health
curl -f http://localhost:8084/actuator/health
curl -f http://localhost:8085/actuator/health
curl -I http://localhost:5173
```

验证登录 API：

```bash
curl -s http://localhost:8085/api/platform/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"loginId":"admin","password":"admin"}'
```

## 6. 改代码后的重启方式

### 6.1 只改前端

Compose 中的 `tcp-erp-admin` 容器运行 Vite dev server，通常会自动热更新。必要时重启前端容器：

```bash
docker compose -f docker/docker-compose.local.yml restart tcp-erp-admin
```

### 6.2 改后端 Java 代码或 SQL migration

先重新打包 jar：

```bash
mvn -q -DskipTests package
```

然后重建后端容器进程，让容器读取新 jar：

```bash
docker compose -f docker/docker-compose.local.yml up -d --force-recreate \
  tcp-core-api \
  tcp-quote-api \
  tcp-production-api \
  tcp-delivery-finance-api \
  tcp-platform-api
```

如果只改了某个服务，也可以只重启对应服务。例如：

```bash
mvn -q -DskipTests -pl services/tcp-platform-api -am package
docker compose -f docker/docker-compose.local.yml up -d --force-recreate tcp-platform-api
```

## 7. 停止与清理

停止容器但保留数据库数据：

```bash
docker compose -f docker/docker-compose.local.yml down
```

停止并删除本地数据库、MinIO 和依赖缓存卷：

```bash
docker compose -f docker/docker-compose.local.yml down -v
```

`down -v` 会删除本地开发数据。只在确认可以重建本地库时使用。

## 8. 连接 MySQL

进入交互式 MySQL：

```bash
docker compose -f docker/docker-compose.local.yml exec mysql \
  mysql -utcp -ptcp tcp_erp
```

使用 root 账号：

```bash
docker compose -f docker/docker-compose.local.yml exec mysql \
  mysql -uroot -proot tcp_erp
```

从宿主机执行一条 SQL：

```bash
docker compose -f docker/docker-compose.local.yml exec mysql \
  mysql -utcp -ptcp tcp_erp \
  -e "select user_no, login_id, display_name, role_code from platform_users order by user_id;"
```

查看最近执行过的 migration：

```bash
docker compose -f docker/docker-compose.local.yml exec mysql \
  mysql -utcp -ptcp tcp_erp \
  -e "select installed_rank, version, description, success from flyway_schema_history order by installed_rank desc limit 10;"
```

## 9. 执行 SQL 文件

从仓库里的 SQL 文件导入到本地数据库：

```bash
docker compose -f docker/docker-compose.local.yml exec -T mysql \
  mysql -utcp -ptcp tcp_erp < path/to/file.sql
```

从临时 SQL 文件导入：

```bash
cat >/tmp/tcp-erp-local.sql <<'SQL'
select count(*) as user_count from platform_users;
SQL

docker compose -f docker/docker-compose.local.yml exec -T mysql \
  mysql -utcp -ptcp tcp_erp < /tmp/tcp-erp-local.sql
```

带事务执行修改：

```sql
START TRANSACTION;

-- 先 SELECT 确认目标数据
SELECT * FROM platform_users WHERE login_id = 'admin';

-- 再执行修改
UPDATE platform_users
SET display_name = '管理者'
WHERE login_id = 'admin';

-- 核对影响范围
SELECT ROW_COUNT() AS affected_rows;
SELECT * FROM platform_users WHERE login_id = 'admin';

COMMIT;
-- 如发现不对，提交前可执行 ROLLBACK;
```

## 10. 添加正式数据库迁移

正式结构变更、初始化主数据、字段回填应使用 Flyway migration，不要只手工改本地数据库。

迁移文件目录：

```text
services/tcp-common-spring/src/main/resources/db/migration/
```

查看当前最大版本号：

```bash
ls services/tcp-common-spring/src/main/resources/db/migration/V*.sql | sort -V | tail
```

新增 migration 命名格式：

```text
V<下一个数字>__<英文说明>.sql
```

示例：

```text
services/tcp-common-spring/src/main/resources/db/migration/V120__add_customer_delivery_flag.sql
```

新增后重新打包并重启后端服务：

```bash
mvn -q -DskipTests package
docker compose -f docker/docker-compose.local.yml up -d --force-recreate \
  tcp-core-api \
  tcp-quote-api \
  tcp-production-api \
  tcp-delivery-finance-api \
  tcp-platform-api
```

确认 migration 已成功：

```bash
docker compose -f docker/docker-compose.local.yml exec mysql \
  mysql -utcp -ptcp tcp_erp \
  -e "select installed_rank, version, description, success from flyway_schema_history order by installed_rank desc limit 10;"
```

已在本地数据库执行成功的 migration 不要再改原文件内容。需要调整时新增下一号 migration；如果只是本地开发中还没保留数据，可以用 `docker compose -f docker/docker-compose.local.yml down -v` 重建本地库后再验证。

## 11. 常见问题

### 后端容器提示 jar 不存在

先打包：

```bash
mvn -q -DskipTests package
docker compose -f docker/docker-compose.local.yml up -d --force-recreate
```

### API 连不上 MySQL

先确认 MySQL 健康：

```bash
docker compose -f docker/docker-compose.local.yml ps mysql
docker compose -f docker/docker-compose.local.yml logs mysql
```

必要时单独拉起 MySQL，再重启 API：

```bash
docker compose -f docker/docker-compose.local.yml up -d mysql
docker compose -f docker/docker-compose.local.yml up -d --force-recreate \
  tcp-core-api \
  tcp-quote-api \
  tcp-production-api \
  tcp-delivery-finance-api \
  tcp-platform-api
```

### 端口被占用

前端本地入口固定使用 `http://localhost:5173`。如果 5173 被占用，先关闭占用该端口的进程，再启动本仓库环境。

查看端口占用：

```bash
lsof -nP -iTCP:5173 -sTCP:LISTEN
```

### 前端测试在新 Node 版本下出现 localStorage 异常

可加上 Node 参数重跑：

```bash
NODE_OPTIONS=--no-experimental-webstorage npm --workspace apps/tcp-erp-admin test -- --run
```
