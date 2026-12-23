package com.assureme.web;

import com.assureme.model.DocumentType;
import com.assureme.security.AuthUser;
import com.assureme.service.DocumentService;
import java.io.IOException;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class DocumentController {
    private final DocumentService documents;

    @GetMapping
    Map<String, Object> list(@AuthenticationPrincipal AuthUser me, @RequestParam(required = false) String policyId,
            @RequestParam(required = false) String claimId,
            @RequestParam(required = false) DocumentType documentType) {
        return documents.mine(me, policyId, claimId, documentType);
    }

    @PostMapping(path = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> upload(@AuthenticationPrincipal AuthUser me, @RequestPart("file") MultipartFile file,
            @RequestParam DocumentType documentType, @RequestParam(required = false) String policyId,
            @RequestParam(required = false) String claimId) throws IOException {
        return documents.upload(me, file, documentType, policyId, claimId);
    }
}
