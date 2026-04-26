# AGENTS.md — FlowBoard Project

## Architecture

FlowBoard is a **Trello-like task management tool** built as 8 independent Spring Boot 3.2.5 / Java 17 microservices, each with its own MySQL database and Maven build. There is **no parent POM or shared library** — each service is fully self-contained.

| Service | Port | DB | Key Role |
|---|---|---|---|
| `auth-service` | 8081 | `flowboard_auth` | User registration, login, JWT issuance, user lookup |
| `workspace-service` | 8082 | `flowboard_workspace` | Workspaces & workspace membership |
| `board-service` | 8083 | `flowboard_board` | Boards & board membership within workspaces |
| `list-service` | 8084 | `flowboard_list` | Lists (columns) within boards |
| `card-service` | 8085 | `flowboard_card` | Cards/tasks within lists |
| `comment-service` | 8086 | `flowboard_comment` | Comments, attachments, RabbitMQ notification publishing |
| `label-service` | 8087 | `flowboard_label` | Board labels, card-label associations, checklists & items |
| `notification-service` | 8088 | `flowboard_notification` | In-app notifications, RabbitMQ consumer, read-state, bulk dispatch |

## Inter-Service Communication

- Services call each other via **synchronous REST** using `RestTemplate` (most services) or **OpenFeign** (`comment-service`).
- URLs are hardcoded per-environment in each service's `application.properties` (e.g. `auth.service.url=http://localhost:8081`).
- **Internal endpoints** follow the convention `/<resource>/internal/**` and are excluded from JWT auth via both `SecurityConfig` (`permitAll()`) and `JwtAuthenticationFilter` (path bypass). Example: `GET /auth/internal/users/email/{email}`, `GET /boards/internal/{boardId}/members/{userId}/check`.
- `comment-service` publishes events to **RabbitMQ** (exchange: `flowboard.exchange`, routing key: `notification.event`); `notification-service` consumes from queue `flowboard.notification.queue` via `@RabbitListener`.

## Authentication & Security Pattern

- **JWT shared secret** (`jwt.secret`) must be identical across ALL services — each service validates tokens independently using its own `util/JwtUtil.java`.
- `JwtAuthenticationFilter` extracts email from the JWT and sets it as `request.setAttribute("userEmail", email)`. Controllers retrieve it via `request.getAttribute("userEmail")`.
- Authorization is role-based at the entity level (workspace member role, board ADMIN role), not via Spring Security roles.

## Package Structure Convention (per service)

```
com.flowboard.<service>/
  config/          # AppConfig (RestTemplate bean), SecurityConfig
  controller/      # REST controllers
  dto/             # Request/Response DTOs (Lombok @Builder)
  entity/          # JPA @Entity classes (Lombok @Builder, @PrePersist/@PreUpdate)
  enums/           # Enums (BoardRole, Visibility, etc.)
  exception/       # ResourceNotFoundException, UnauthorizedException, GlobalExceptionHandler
  mapper/          # Static mapper classes (e.g. BoardMapper.toResponseDTO())
  repository/      # Spring Data JPA repositories
  security/        # JwtAuthenticationFilter, SecurityConfig
  service/         # Interface (e.g. BoardService)
  serviceImpl/     # Implementation (e.g. BoardServiceImpl)
  util/            # JwtUtil
```

**Note:** `auth-service` puts security classes in `security/` with different naming (`JwtFilter`, `CustomUserDetails`) and has no `serviceImpl/` split — implementation is directly in `service/`.

## Key Patterns

- **Service interface + Impl split**: Non-auth services define a `service/XService.java` interface with a `serviceImpl/XServiceImpl.java` implementation. Auth-service does NOT follow this pattern.
- **Mappers are static utility classes**, not Spring beans — call as `BoardMapper.toResponseDTO(entity)`.
- **DTOs use Lombok `@Builder`**; entities use `@Builder` + `@Getter/@Setter` + `@NoArgsConstructor/@AllArgsConstructor`.
- **GlobalExceptionHandler** (`@RestControllerAdvice`) is duplicated per service with the same structure: returns `Map<String, Object>` with `timestamp`, `status`, `error`, `message`.
- **Cross-service user resolution**: Almost every write operation calls `auth-service` to resolve email→userId via `resolveUserIdFromEmail()`, then checks membership on the upstream service (workspace or board).

## Build & Run

```sh
# Build a single service
cd <service-name> && ./mvnw clean package -DskipTests

# Run a single service
cd <service-name> && ./mvnw spring-boot:run

# Run tests
cd <service-name> && ./mvnw test
```

**Prerequisites**: MySQL on localhost:3306 with databases `flowboard_auth`, `flowboard_workspace`, `flowboard_board`, `flowboard_list`, `flowboard_card`, `flowboard_comment`, `flowboard_label`, `flowboard_notification`. Schema is auto-created via `spring.jpa.hibernate.ddl-auto=update`. `comment-service` and `notification-service` also require RabbitMQ on localhost:5672.

