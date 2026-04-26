package com.flowboard.label.controller;

import com.flowboard.label.dto.*;
import com.flowboard.label.service.LabelService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/checklists")
@RequiredArgsConstructor
public class ChecklistController {

    private final LabelService labelService;

    private String getEmail(HttpServletRequest request) {
        String email = (String) request.getAttribute("userEmail");
        if (email == null) throw new IllegalStateException("User not authenticated");
        return email;
    }

    // ─── Checklist CRUD ─────────────────────────────────────────────────────

    /**
     * POST /checklists
     * Create a new checklist on a card.
     */
    @PostMapping
    public ResponseEntity<ChecklistResponseDTO> createChecklist(
            @Valid @RequestBody ChecklistRequestDTO dto,
            HttpServletRequest request) {
        return ResponseEntity.ok(labelService.createChecklist(dto, getEmail(request)));
    }

    /**
     * GET /checklists/card/{cardId}
     * Get all checklists for a card with items and progress.
     */
    @GetMapping("/card/{cardId}")
    public ResponseEntity<List<ChecklistResponseDTO>> getChecklistsByCard(@PathVariable Long cardId) {
        return ResponseEntity.ok(labelService.getChecklistsByCard(cardId));
    }

    /**
     * DELETE /checklists/{checklistId}
     * Delete a checklist and all its items.
     */
    @DeleteMapping("/{checklistId}")
    public ResponseEntity<String> deleteChecklist(
            @PathVariable Long checklistId,
            HttpServletRequest request) {
        labelService.deleteChecklist(checklistId, getEmail(request));
        return ResponseEntity.ok("Checklist deleted successfully");
    }

    /**
     * GET /checklists/{checklistId}/progress
     * Get completion progress for a checklist.
     */
    @GetMapping("/{checklistId}/progress")
    public ResponseEntity<ChecklistProgressDTO> getChecklistProgress(@PathVariable Long checklistId) {
        return ResponseEntity.ok(labelService.getChecklistProgress(checklistId));
    }

    // ─── Checklist Items ────────────────────────────────────────────────────

    /**
     * POST /checklists/items
     * Add an item to a checklist.
     */
    @PostMapping("/items")
    public ResponseEntity<ChecklistItemResponseDTO> addItem(
            @Valid @RequestBody ChecklistItemRequestDTO dto,
            HttpServletRequest request) {
        return ResponseEntity.ok(labelService.addItem(dto, getEmail(request)));
    }

    /**
     * PUT /checklists/items/{itemId}/toggle
     * Toggle completion state of a checklist item.
     */
    @PutMapping("/items/{itemId}/toggle")
    public ResponseEntity<ChecklistItemResponseDTO> toggleItem(
            @PathVariable Long itemId,
            HttpServletRequest request) {
        return ResponseEntity.ok(labelService.toggleItem(itemId, getEmail(request)));
    }

    /**
     * PUT /checklists/items/{itemId}
     * Update a checklist item (text, assignee, dueDate).
     */
    @PutMapping("/items/{itemId}")
    public ResponseEntity<ChecklistItemResponseDTO> updateItem(
            @PathVariable Long itemId,
            @Valid @RequestBody ChecklistItemRequestDTO dto,
            HttpServletRequest request) {
        return ResponseEntity.ok(labelService.updateItem(itemId, dto, getEmail(request)));
    }

    /**
     * DELETE /checklists/items/{itemId}
     * Delete a checklist item.
     */
    @DeleteMapping("/items/{itemId}")
    public ResponseEntity<String> deleteItem(
            @PathVariable Long itemId,
            HttpServletRequest request) {
        labelService.deleteItem(itemId, getEmail(request));
        return ResponseEntity.ok("Checklist item deleted successfully");
    }

    // ─── Internal Endpoints (no JWT) ────────────────────────────────────────

    /**
     * GET /checklists/internal/card/{cardId}
     * Used by other services to fetch checklists for a card.
     */
    @GetMapping("/internal/card/{cardId}")
    public ResponseEntity<List<ChecklistResponseDTO>> getChecklistsByCardInternal(@PathVariable Long cardId) {
        return ResponseEntity.ok(labelService.getChecklistsByCard(cardId));
    }
}

