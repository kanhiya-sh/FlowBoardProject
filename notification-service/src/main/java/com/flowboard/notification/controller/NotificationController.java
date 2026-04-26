package com.flowboard.notification.controller;

import com.flowboard.notification.dto.*;
import com.flowboard.notification.service.NotificationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;
    private final RestTemplate restTemplate;

    @Value("${auth.service.url}")
    private String authServiceUrl;

    // ─── Helper ──────────────────────────────────────────────────────────────

    private Long resolveUserId(HttpServletRequest request) {
        String email = (String) request.getAttribute("userEmail");
        if (email == null) throw new IllegalStateException("User not authenticated");
        String url = authServiceUrl + "/auth/internal/users/email/" + email;
        try {
            UserResponseDTO user = restTemplate.getForObject(url, UserResponseDTO.class);
            if (user == null || user.getUserId() == null) {
                throw new IllegalStateException("Could not resolve user from Auth service");
            }
            return user.getUserId();
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to resolve userId: {}", e.getMessage());
            throw new IllegalStateException("Auth service unavailable: " + e.getMessage());
        }
    }

    // ─── Retrieval ──────────────────────────────────────────────────────────

    /**
     * GET /notifications
     * Get all notifications for the authenticated user.
     */
    @GetMapping
    public ResponseEntity<List<NotificationResponseDTO>> getMyNotifications(HttpServletRequest request) {
        Long userId = resolveUserId(request);
        return ResponseEntity.ok(notificationService.getByRecipient(userId));
    }

    /**
     * GET /notifications/unread
     * Get only unread notifications for the authenticated user.
     */
    @GetMapping("/unread")
    public ResponseEntity<List<NotificationResponseDTO>> getUnreadNotifications(HttpServletRequest request) {
        Long userId = resolveUserId(request);
        return ResponseEntity.ok(notificationService.getUnreadByRecipient(userId));
    }

    /**
     * GET /notifications/unread/count
     * Get unread notification count for the authenticated user.
     */
    @GetMapping("/unread/count")
    public ResponseEntity<Long> getUnreadCount(HttpServletRequest request) {
        Long userId = resolveUserId(request);
        return ResponseEntity.ok(notificationService.getUnreadCount(userId));
    }

    /**
     * GET /notifications/recipient/{recipientId}
     * Get all notifications for a specific user (admin use).
     */
    @GetMapping("/recipient/{recipientId}")
    public ResponseEntity<List<NotificationResponseDTO>> getByRecipient(@PathVariable Long recipientId) {
        return ResponseEntity.ok(notificationService.getByRecipient(recipientId));
    }

    // ─── Read State ─────────────────────────────────────────────────────────

    /**
     * PUT /notifications/{notificationId}/read
     * Mark a single notification as read.
     */
    @PutMapping("/{notificationId}/read")
    public ResponseEntity<NotificationResponseDTO> markAsRead(@PathVariable Long notificationId) {
        return ResponseEntity.ok(notificationService.markAsRead(notificationId));
    }

    /**
     * PUT /notifications/read-all
     * Mark all notifications as read for the authenticated user.
     */
    @PutMapping("/read-all")
    public ResponseEntity<String> markAllRead(HttpServletRequest request) {
        Long userId = resolveUserId(request);
        notificationService.markAllRead(userId);
        return ResponseEntity.ok("All notifications marked as read");
    }

    /**
     * DELETE /notifications/read
     * Delete all read notifications for the authenticated user.
     */
    @DeleteMapping("/read")
    public ResponseEntity<String> deleteRead(HttpServletRequest request) {
        Long userId = resolveUserId(request);
        notificationService.deleteRead(userId);
        return ResponseEntity.ok("Read notifications deleted");
    }

    // ─── Delete ─────────────────────────────────────────────────────────────

    /**
     * DELETE /notifications/{notificationId}
     * Delete a single notification.
     */
    @DeleteMapping("/{notificationId}")
    public ResponseEntity<String> deleteNotification(@PathVariable Long notificationId) {
        notificationService.deleteNotification(notificationId);
        return ResponseEntity.ok("Notification deleted successfully");
    }

    // ─── Send (REST — for direct API testing or admin use) ──────────────────

    /**
     * POST /notifications
     * Send a single notification (e.g., admin-triggered or direct REST call).
     */
    @PostMapping
    public ResponseEntity<NotificationResponseDTO> send(
            @Valid @RequestBody NotificationRequestDTO dto) {
        return ResponseEntity.ok(notificationService.send(dto));
    }

    /**
     * POST /notifications/bulk
     * Send bulk notifications (admin broadcast).
     */
    @PostMapping("/bulk")
    public ResponseEntity<List<NotificationResponseDTO>> sendBulk(
            @Valid @RequestBody BulkNotificationRequestDTO dto) {
        return ResponseEntity.ok(notificationService.sendBulk(dto.getNotifications()));
    }

    // ─── Platform Admin ─────────────────────────────────────────────────────

    /**
     * GET /notifications/all
     * Get ALL notifications across all users (Platform Admin).
     */
    @GetMapping("/all")
    public ResponseEntity<List<NotificationResponseDTO>> getAll() {
        return ResponseEntity.ok(notificationService.getAll());
    }

    // ─── Internal Endpoints (no JWT) ────────────────────────────────────────

    /**
     * POST /notifications/internal/send
     * Used by other services to send a notification without JWT.
     */
    @PostMapping("/internal/send")
    public ResponseEntity<NotificationResponseDTO> sendInternal(
            @Valid @RequestBody NotificationRequestDTO dto) {
        return ResponseEntity.ok(notificationService.send(dto));
    }

    /**
     * GET /notifications/internal/unread/{recipientId}/count
     * Used by other services to get unread count.
     */
    @GetMapping("/internal/unread/{recipientId}/count")
    public ResponseEntity<Long> getUnreadCountInternal(@PathVariable Long recipientId) {
        return ResponseEntity.ok(notificationService.getUnreadCount(recipientId));
    }
}

