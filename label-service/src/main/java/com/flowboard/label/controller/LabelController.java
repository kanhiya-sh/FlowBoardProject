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
@RequestMapping("/labels")
@RequiredArgsConstructor
public class LabelController {

    private final LabelService labelService;

    private String getEmail(HttpServletRequest request) {
        String email = (String) request.getAttribute("userEmail");
        if (email == null) throw new IllegalStateException("User not authenticated");
        return email;
    }

    // ─── Label CRUD ─────────────────────────────────────────────────────────

    /**
     * POST /labels
     * Create a new label for a board.
     */
    @PostMapping
    public ResponseEntity<LabelResponseDTO> createLabel(
            @Valid @RequestBody LabelRequestDTO dto,
            HttpServletRequest request) {
        return ResponseEntity.ok(labelService.createLabel(dto, getEmail(request)));
    }

    /**
     * GET /labels/board/{boardId}
     * Get all labels for a board.
     */
    @GetMapping("/board/{boardId}")
    public ResponseEntity<List<LabelResponseDTO>> getLabelsByBoard(@PathVariable Long boardId) {
        return ResponseEntity.ok(labelService.getLabelsByBoard(boardId));
    }

    /**
     * PUT /labels/{labelId}
     * Update a label (name or color).
     */
    @PutMapping("/{labelId}")
    public ResponseEntity<LabelResponseDTO> updateLabel(
            @PathVariable Long labelId,
            @Valid @RequestBody LabelRequestDTO dto,
            HttpServletRequest request) {
        return ResponseEntity.ok(labelService.updateLabel(labelId, dto, getEmail(request)));
    }

    /**
     * DELETE /labels/{labelId}
     * Delete a label and all its card associations.
     */
    @DeleteMapping("/{labelId}")
    public ResponseEntity<String> deleteLabel(
            @PathVariable Long labelId,
            HttpServletRequest request) {
        labelService.deleteLabel(labelId, getEmail(request));
        return ResponseEntity.ok("Label deleted successfully");
    }

    // ─── Card-Label Association ─────────────────────────────────────────────

    /**
     * POST /labels/{labelId}/card/{cardId}
     * Attach a label to a card.
     */
    @PostMapping("/{labelId}/card/{cardId}")
    public ResponseEntity<String> addLabelToCard(
            @PathVariable Long labelId,
            @PathVariable Long cardId,
            HttpServletRequest request) {
        labelService.addLabelToCard(cardId, labelId, getEmail(request));
        return ResponseEntity.ok("Label added to card successfully");
    }

    /**
     * DELETE /labels/{labelId}/card/{cardId}
     * Remove a label from a card.
     */
    @DeleteMapping("/{labelId}/card/{cardId}")
    public ResponseEntity<String> removeLabelFromCard(
            @PathVariable Long labelId,
            @PathVariable Long cardId,
            HttpServletRequest request) {
        labelService.removeLabelFromCard(cardId, labelId, getEmail(request));
        return ResponseEntity.ok("Label removed from card successfully");
    }

    /**
     * GET /labels/card/{cardId}
     * Get all labels attached to a specific card.
     */
    @GetMapping("/card/{cardId}")
    public ResponseEntity<List<LabelResponseDTO>> getLabelsForCard(@PathVariable Long cardId) {
        return ResponseEntity.ok(labelService.getLabelsForCard(cardId));
    }

    // ─── Internal Endpoints (service-to-service, no JWT) ────────────────────

    /**
     * GET /labels/internal/card/{cardId}
     * Used by other services to fetch labels for a card.
     */
    @GetMapping("/internal/card/{cardId}")
    public ResponseEntity<List<LabelResponseDTO>> getLabelsForCardInternal(@PathVariable Long cardId) {
        return ResponseEntity.ok(labelService.getLabelsForCard(cardId));
    }
}

