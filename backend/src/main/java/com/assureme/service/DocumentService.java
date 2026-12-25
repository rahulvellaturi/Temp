package com.assureme.service;

import com.assureme.dto.Views;
import com.assureme.exception.ApiException;
import com.assureme.model.Document;
import com.assureme.model.DocumentType;
import com.assureme.repository.DocumentRepository;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import java.io.IOException;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Transactional
public class DocumentService {
    private static final Set<String> ALLOWED = Set.of("application/pdf", "image/jpeg", "image/png", "image/gif",
            "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");

    private final DocumentRepository documents;
    private final UserRepository users;
    private final PolicyService policies;
    private final ClaimService claims;
    private final FileStorage storage;

    @Transactional(readOnly = true)
    public Map<String, Object> mine(AuthUser me, String policyId, String claimId, DocumentType type) {
        var filter = new Queries.Filter<Document>()
                .eq(r -> r.get("user").get("id"), me.id())
                .eq(r -> r.get("policy").get("id"), policyId)
                .eq(r -> r.get("claim").get("id"), claimId)
                .eq(r -> r.get("documentType"), type);
        return Map.of("documents", documents.findAll(filter.build(), Sort.by(Sort.Direction.DESC, "uploadedAt"))
                .stream()
                .map(DocumentService::view)
                .toList());
    }

    public Map<String, Object> upload(AuthUser me, MultipartFile file, DocumentType type, String policyId,
            String claimId) throws IOException {
        if (file.isEmpty() || !ALLOWED.contains(file.getContentType())) {
            throw ApiException.badRequest("Invalid file type");
        }
        Document document = new Document();
        if (policyId != null && !policyId.isBlank()) {
            document.setPolicy(policies.owned(policyId, me));
        }
        if (claimId != null && !claimId.isBlank()) {
            document.setClaim(claims.owned(claimId, me));
        }
        document.setFilename(file.getOriginalFilename());
        document.setFileType(file.getContentType());
        document.setFileSize((int) file.getSize());
        document.setUrl(storage.store(me.id(), file));
        document.setUser(users.getReferenceById(me.id()));
        document.setDocumentType(type);
        document.setUploadedBy(me.id());
        return Map.of("message", "Document uploaded successfully", "document",
                view(documents.saveAndFlush(document)));
    }

    private static Views.DocumentView view(Document d) {
        return Views.DocumentView.of(d, Views.PolicyRef.of(d.getPolicy()), Views.ClaimRef.of(d.getClaim()));
    }
}
