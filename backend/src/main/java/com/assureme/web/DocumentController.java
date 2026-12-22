package com.assureme.web;

import com.assureme.config.AppProperties;
import com.assureme.model.Document;
import com.assureme.model.DocumentType;
import com.assureme.repository.ClaimRepository;
import com.assureme.repository.DocumentRepository;
import com.assureme.repository.PolicyRepository;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import jakarta.persistence.criteria.Predicate;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private static final Set<String> ALLOWED = Set.of("application/pdf", "image/jpeg", "image/png", "image/gif",
            "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");

    private final DocumentRepository documents;
    private final PolicyRepository policies;
    private final ClaimRepository claims;
    private final UserRepository users;
    private final AppProperties.Cloudinary cloudinary;

    DocumentController(DocumentRepository documents, PolicyRepository policies, ClaimRepository claims,
            UserRepository users, AppProperties props) {
        this.documents = documents;
        this.policies = policies;
        this.claims = claims;
        this.users = users;
        this.cloudinary = props.cloudinary();
    }

    @GetMapping
    Map<String, Object> list(@AuthenticationPrincipal AuthUser me, @RequestParam(required = false) String policyId,
            @RequestParam(required = false) String claimId,
            @RequestParam(required = false) DocumentType documentType) {
        Specification<Document> filter = (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            where.add(cb.equal(root.get("user").get("id"), me.id()));
            if (policyId != null) where.add(cb.equal(root.get("policy").get("id"), policyId));
            if (claimId != null) where.add(cb.equal(root.get("claim").get("id"), claimId));
            if (documentType != null) where.add(cb.equal(root.get("documentType"), documentType));
            return cb.and(where.toArray(Predicate[]::new));
        };
        return Map.of("documents", documents.findAll(filter, Sort.by(Sort.Direction.DESC, "uploadedAt")).stream()
                .map(DocumentController::view)
                .toList());
    }

    @PostMapping(path = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> upload(@AuthenticationPrincipal AuthUser me, @RequestPart("file") MultipartFile file,
            @RequestParam DocumentType documentType, @RequestParam(required = false) String policyId,
            @RequestParam(required = false) String claimId) throws IOException {
        if (file.isEmpty() || !ALLOWED.contains(file.getContentType())) {
            throw ApiException.badRequest("Invalid file type");
        }
        Document document = new Document();
        if (policyId != null && !policyId.isBlank()) {
            document.setPolicy(policies.findByIdAndUserId(policyId, me.id())
                    .orElseThrow(() -> ApiException.notFound("Policy")));
        }
        if (claimId != null && !claimId.isBlank()) {
            document.setClaim(claims.findByIdAndUserId(claimId, me.id())
                    .orElseThrow(() -> ApiException.notFound("Claim")));
        }
        document.setFilename(file.getOriginalFilename());
        document.setFileType(file.getContentType());
        document.setFileSize((int) file.getSize());
        document.setUrl(store(me, file));
        document.setUser(users.getReferenceById(me.id()));
        document.setDocumentType(documentType);
        document.setUploadedBy(me.id());
        return Map.of("message", "Document uploaded successfully", "document",
                view(documents.saveAndFlush(document)));
    }

    private static Views.DocumentView view(Document d) {
        return Views.DocumentView.of(d, Views.PolicyRef.of(d.getPolicy()), Views.ClaimRef.of(d.getClaim()));
    }

    /** Signed upload to Cloudinary's REST API. */
    private String store(AuthUser me, MultipartFile file) throws IOException {
        if (cloudinary.cloudName().isBlank() || cloudinary.apiKey().isBlank() || cloudinary.apiSecret().isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "File storage is not configured");
        }
        String timestamp = String.valueOf(System.currentTimeMillis() / 1000);
        String publicId = me.id() + "_" + System.currentTimeMillis();
        String signed = "folder=assureme-documents&public_id=" + publicId + "&timestamp=" + timestamp;

        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("file", new ByteArrayResource(file.getBytes()) {
            @Override
            public String getFilename() {
                return file.getOriginalFilename();
            }
        });
        form.add("folder", "assureme-documents");
        form.add("public_id", publicId);
        form.add("timestamp", timestamp);
        form.add("api_key", cloudinary.apiKey());
        form.add("signature", sha1(signed + cloudinary.apiSecret()));

        Map<?, ?> result = RestClient.create()
                .post()
                .uri("https://api.cloudinary.com/v1_1/{cloud}/auto/upload", cloudinary.cloudName())
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(form)
                .retrieve()
                .body(Map.class);
        return (String) result.get("secure_url");
    }

    private static String sha1(String value) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-1").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
