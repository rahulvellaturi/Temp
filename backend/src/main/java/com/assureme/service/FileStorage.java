package com.assureme.service;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import com.assureme.config.AppProperties;
import com.assureme.exception.ApiException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Map;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

/** Signed uploads to Cloudinary's REST API. */
@Component
class FileStorage {
    private final AppProperties.Cloudinary cloudinary;

    private final Path folder;

    FileStorage(AppProperties props, @Value("${app.upload-dir:uploads}") String uploadDir) {
        this.cloudinary = props.cloudinary();
        this.folder = Path.of(uploadDir).toAbsolutePath();
    }

    /** A file saved by {@link #store} on this server. */
    Path local(String url) {
        return folder.resolve(url.substring("local:".length()));
    }

    /** Returns the public address of the stored file. */
    String store(String owner, MultipartFile file) throws IOException {
        if (cloudinary.cloudName().isBlank() || cloudinary.apiKey().isBlank() || cloudinary.apiSecret().isBlank()) {
            // The name is generated here, so nothing the client sends can steer the path
            String name = UUID.randomUUID().toString();
            Files.createDirectories(folder);
            file.transferTo(folder.resolve(name));
            return "local:" + name;
        }
        String timestamp = String.valueOf(System.currentTimeMillis() / 1000);
        String publicId = owner + "_" + System.currentTimeMillis();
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
            return HexFormat.of()
                    .formatHex(MessageDigest.getInstance("SHA-1").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
