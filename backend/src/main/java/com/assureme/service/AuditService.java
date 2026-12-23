package com.assureme.service;

import com.assureme.model.AuditLog;
import com.assureme.repository.AuditLogRepository;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class AuditService {
    private final AuditLogRepository auditLogs;
    private final UserRepository users;

    void record(AuthUser admin, String action, String type, String targetId, Map<String, Object> details) {
        AuditLog entry = new AuditLog();
        entry.setAdminUser(users.getReferenceById(admin.id()));
        entry.setAction(action);
        entry.setTargetType(type);
        entry.setTargetId(targetId);
        entry.setDetails(details);
        auditLogs.save(entry);
    }

    void record(AuthUser admin, String action, String type, String targetId) {
        record(admin, action, type, targetId, null);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> latest() {
        return Map.of("logs", auditLogs.findAll(Queries.newest(1, 100, "timestamp")).stream().map(a -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", a.getId());
            row.put("actor", a.getAdminUser() == null ? "System"
                    : a.getAdminUser().getFirstName() + " " + a.getAdminUser().getLastName());
            row.put("action", a.getAction());
            row.put("target", a.getTargetType());
            row.put("targetId", a.getTargetId());
            row.put("timestamp", a.getTimestamp());
            return row;
        }).toList());
    }
}
