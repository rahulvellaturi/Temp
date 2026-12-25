package com.assureme;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.assureme.security.Totp;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.time.Duration;
import org.springframework.mock.web.MockMultipartFile;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.json.JsonMapper;

/** Runs the whole application against a real, throwaway PostgreSQL with the demo data. */
@SpringBootTest(properties = "app.seed-portfolio=false")
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class ApiIntegrationTest {

    static final EmbeddedPostgres POSTGRES = start();

    static EmbeddedPostgres start() {
        try {
            // Generous start-up wait and small buffers so it also works on a busy or small machine
            return EmbeddedPostgres.builder()
                    .setPGStartupWait(Duration.ofSeconds(90))
                    .setServerConfig("shared_buffers", "16MB")
                    .setServerConfig("max_connections", "30")
                    .start();
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> POSTGRES.getJdbcUrl("postgres", "postgres"));
        registry.add("spring.datasource.username", () -> "postgres");
        registry.add("spring.datasource.password", () -> "postgres");
    }

    @Autowired MockMvc mvc;
    @Autowired JsonMapper json;

    private String login(String email, String password) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + json.readTree(body).get("token").asString();
    }

    @Test
    void clientSeesOnlyTheirOwnRecords() throws Exception {
        String john = login("john.doe@example.com", "client123");
        mvc.perform(get("/api/policies").header("Authorization", john))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.policies.length()").value(1))
                .andExpect(jsonPath("$.policies[0].policyNumber").value("AUTO-2024-001"))
                .andExpect(jsonPath("$.policies[0].endDate").value("2024-12-31T00:00:00.000Z"));
        mvc.perform(get("/api/claims").header("Authorization", john))
                .andExpect(jsonPath("$.claims[?(@.claimNumber == 'CLM-2024-001')]").exists())
                .andExpect(jsonPath("$.claims[?(@.claimNumber == 'CLM-2024-002')]").doesNotExist());
        mvc.perform(get("/api/payments").header("Authorization", john))
                .andExpect(jsonPath("$.payments[0].policy.policyNumber").value("AUTO-2024-001"));
    }

    @Test
    void accessControlIsEnforced() throws Exception {
        mvc.perform(get("/api/policies")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/policies").header("Authorization", "Bearer nonsense"))
                .andExpect(status().isUnauthorized());
        String john = login("john.doe@example.com", "client123");
        mvc.perform(get("/api/admin/users").header("Authorization", john)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/claims").header("Authorization", john)).andExpect(status().isForbidden());
    }

    @Test
    void registrationCannotGrantAStaffRole() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content("""
                        {"email":"new@example.com","password":"longenough1","firstName":"New","lastName":"Person",
                         "role":"SUPER_ADMIN"}"""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("CLIENT"))
                .andExpect(jsonPath("$.user.password").doesNotExist());
    }

    @Test
    void clientFilesAClaimAndStaffApproveIt() throws Exception {
        String john = login("john.doe@example.com", "client123");
        String policies = mvc.perform(get("/api/policies").header("Authorization", john))
                .andReturn().getResponse().getContentAsString();
        String policyId = json.readTree(policies).get("policies").get(0).get("id").asString();

        String created = mvc.perform(post("/api/claims").header("Authorization", john)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"policyId\":\"" + policyId + "\",\"incidentDate\":\"2024-03-01\","
                                + "\"incidentLocation\":\"Car park\",\"description\":\"Scratched rear bumper\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String claimId = json.readTree(created).get("claim").get("id").asString();

        String manager = login("manager@assureme.com", "admin123");
        mvc.perform(put("/api/admin/claims/" + claimId + "/status").header("Authorization", manager)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.claim.status").value("APPROVED"));
    }

    @Test
    void staffListsAndDashboardLoad() throws Exception {
        String manager = login("manager@assureme.com", "admin123");
        for (String path : new String[] {"users?search=doe", "policies?search=jane&status=ACTIVE",
                "claims?search=CLM-2024", "policy-requests", "dashboard"}) {
            mvc.perform(get("/api/admin/" + path).header("Authorization", manager)).andExpect(status().isOk());
        }
        mvc.perform(get("/api/admin/users?search=doe").header("Authorization", manager))
                .andExpect(jsonPath("$.users[0].email").value("john.doe@example.com"))
                .andExpect(jsonPath("$.users[0]._count.policies").value(1))
                .andExpect(jsonPath("$.users[0].password").doesNotExist());
    }

    private String send(MockHttpServletRequestBuilder request, String token, String body, int expected)
            throws Exception {
        request.header("Authorization", token);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        return mvc.perform(request).andExpect(status().is(expected)).andReturn().getResponse().getContentAsString();
    }

    @Test
    void clientPaymentsMessagesAndChangeRequestsWork() throws Exception {
        String john = login("john.doe@example.com", "client123");
        String manager = login("manager@assureme.com", "admin123");
        String policyId = json.readTree(send(get("/api/policies"), john, null, 200))
                .get("policies").get(0).get("id").asString();
        String claims = send(get("/api/claims"), john, null, 200);
        String claimId = json.readTree(claims).get("claims").valueStream()
                .filter(c -> c.get("claimNumber").asString().equals("CLM-2024-001"))
                .findFirst().orElseThrow().get("id").asString();

        send(get("/api/policies/" + policyId), john, null, 200);
        send(get("/api/claims/" + claimId), john, null, 200);
        send(post("/api/payments"), john,
                "{\"policyId\":\"" + policyId + "\",\"amount\":42.5,\"paymentMethodToken\":\"tok_test\"}", 201);
        send(post("/api/payments"), john, "{\"amount\":-1,\"paymentMethodToken\":\"tok_test\"}", 400);
        send(get("/api/payments/billing/statements"), john, null, 200);

        String message = send(post("/api/messages"), john,
                "{\"claimId\":\"" + claimId + "\",\"content\":\"Any news?\"}", 201);
        send(put("/api/messages/" + json.readTree(message).get("messageData").get("id").asString() + "/read"),
                john, null, 200);
        send(get("/api/messages?unreadOnly=true"), john, null, 200);

        String requestId = json.readTree(send(post("/api/policies/" + policyId + "/change-request"), john,
                "{\"requestType\":\"Add Driver\",\"requestDetails\":{\"name\":\"Sam\"}}", 201))
                .get("requestId").asString();
        send(get("/api/policies/requests"), john, null, 200);
        send(put("/api/admin/policy-requests/" + requestId + "/status"), manager,
                "{\"status\":\"APPROVED\",\"adminNotes\":\"ok\"}", 200);

        send(get("/api/documents?claimId=" + claimId), john, null, 200);
        mvc.perform(multipart("/api/documents/upload")
                        .file(new MockMultipartFile("file", "a.pdf", "application/pdf", new byte[] {1, 2, 3}))
                        .param("documentType", "CLAIM_SUPPORT")
                        .header("Authorization", john))
                .andExpect(status().isCreated()); // no Cloudinary keys in tests, so the file is kept on disk
    }

    @Test
    void staffCanAssignAdjustersAndDeactivateAccounts() throws Exception {
        String manager = login("manager@assureme.com", "admin123");
        String adjusterId = json.readTree(send(get("/api/admin/users?search=adjuster@"), manager, null, 200))
                .get("users").get(0).get("id").asString();
        String claimId = json.readTree(send(get("/api/admin/claims?search=CLM-2024-002"), manager, null, 200))
                .get("claims").get(0).get("id").asString();
        send(put("/api/admin/claims/" + claimId + "/assign-adjuster"), manager,
                "{\"adjusterId\":\"" + adjusterId + "\"}", 200);

        String demo = login("client@assureme.com", "client123");
        String demoId = json.readTree(send(get("/api/auth/me"), demo, null, 200)).get("user").get("id").asString();
        send(put("/api/admin/users/" + demoId + "/status"), manager, "{\"isActive\":false}", 200);
        send(get("/api/auth/me"), demo, null, 401); // an existing token stops working at once
        send(put("/api/admin/users/" + demoId + "/status"), manager, "{\"isActive\":true}", 200);
    }

    @Test
    void accountSettingsWork() throws Exception {
        String jane = login("jane.smith@example.com", "client123");
        send(put("/api/users/profile"), jane, "{\"city\":\"Oakland\"}", 200);
        send(put("/api/auth/change-password"), jane,
                "{\"currentPassword\":\"wrong\",\"newPassword\":\"longenough1\"}", 400);
        String setup = send(post("/api/auth/mfa/setup"), jane, null, 200);
        String secret = json.readTree(setup).get("secret").asString();
        send(post("/api/auth/mfa/verify"), jane,
                "{\"token\":\"" + Totp.code(secret, System.currentTimeMillis() / 30_000) + "\"}", 200);
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"jane.smith@example.com\",\"password\":\"client123\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.details.mfaRequired").value(true));
    }

    @Test
    void adminsCanSaveUsersAndPoliciesButOtherStaffCannot() throws Exception {
        String manager = login("manager@assureme.com", "admin123");
        String newClient = "{\"email\":\"made@example.com\",\"password\":\"temp-pass-1\","
                + "\"firstName\":\"Made\",\"lastName\":\"ByAdmin\",\"role\":\"CLIENT\"}";
        send(post("/api/admin/users"), login("billing@assureme.com", "billing123"), newClient, 403);
        send(post("/api/admin/users"), manager, newClient.replace("CLIENT", "SUPER_ADMIN"), 403);
        String id = json.readTree(send(post("/api/admin/users"), manager, newClient, 201))
                .get("user").get("id").asString();
        send(post("/api/admin/users"), manager, newClient, 409);
        login("made@example.com", "temp-pass-1");
        send(put("/api/admin/users/" + id), manager,
                "{\"email\":\"made@example.com\",\"firstName\":\"Renamed\",\"lastName\":\"ByAdmin\"}", 200);

        String policy = "{\"userId\":\"" + id + "\",\"policyType\":\"LIFE\",\"premiumAmount\":900,"
                + "\"deductible\":0,\"coverage\":250000,\"startDate\":\"2026-01-01\","
                + "\"endDate\":\"2027-01-01\",\"description\":\"Term life\"}";
        String policyId = json.readTree(send(post("/api/admin/policies"), manager, policy, 201))
                .get("policy").get("id").asString();
        send(put("/api/admin/policies/" + policyId), manager,
                "{\"premiumAmount\":950,\"deductible\":0,\"coverage\":300000,\"description\":\"Updated\"}", 200);
        send(put("/api/admin/policies/" + policyId + "/status"), manager, "{\"status\":\"CANCELLED\"}", 200);
        mvc.perform(get("/api/admin/policies?userId=" + id).header("Authorization", manager))
                .andExpect(jsonPath("$.policies[0].premiumAmount").value(950.0))
                .andExpect(jsonPath("$.policies[0].status").value("CANCELLED"))
                .andExpect(jsonPath("$.policies[0].coverageDetails.limit").value("$300,000"));
    }

    @Test
    void staffOnlyReachWhatTheirJobNeeds() throws Exception {
        String billing = login("billing@assureme.com", "billing123");
        String adjuster = login("adjuster@assureme.com", "adjuster123");
        String manager = login("manager@assureme.com", "admin123");
        for (String staff : new String[] {billing, adjuster}) {
            mvc.perform(get("/api/admin/dashboard").header("Authorization", staff)).andExpect(status().isOk());
            mvc.perform(get("/api/admin/policies").header("Authorization", staff)).andExpect(status().isOk());
            mvc.perform(get("/api/admin/users").header("Authorization", staff)).andExpect(status().isForbidden());
        }
        mvc.perform(get("/api/admin/claims").header("Authorization", adjuster)).andExpect(status().isOk());
        mvc.perform(get("/api/admin/claims").header("Authorization", billing)).andExpect(status().isForbidden());

        String users = mvc.perform(get("/api/admin/users?search=admin@assureme.com").header("Authorization", manager))
                .andReturn().getResponse().getContentAsString();
        String superAdmin = json.readTree(users).get("users").get(0).get("id").asString();
        send(put("/api/admin/users/" + superAdmin + "/status"), billing, "{\"isActive\":false}", 403);
        send(put("/api/admin/users/" + superAdmin + "/status"), manager, "{\"isActive\":false}", 403);
    }

    @Test
    void newRolesAreLimitedAndNotificationsReachTheirOwner() throws Exception {
        String agent = login("agent@assureme.com", "agent123");
        String auditor = login("auditor@assureme.com", "audit123");
        String support = login("support@assureme.com", "support123");
        mvc.perform(get("/api/admin/users").header("Authorization", agent)).andExpect(status().isOk());
        mvc.perform(get("/api/admin/claims").header("Authorization", agent)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/audit-logs").header("Authorization", auditor)).andExpect(status().isOk());
        mvc.perform(get("/api/admin/audit-logs").header("Authorization", support)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/analytics").header("Authorization", auditor)).andExpect(status().isOk());
        send(put("/api/admin/claims/any/status"), auditor, "{\"status\":\"PAID\"}", 403);

        String john = login("john.doe@example.com", "client123");
        send(post("/api/policies/quote-requests"), john, "{\"product\":\"Auto\",\"details\":\"New car\"}", 201);
        mvc.perform(get("/api/notifications").header("Authorization", john))
                .andExpect(jsonPath("$.notifications[0].title").value("Quote request sent"));
        mvc.perform(get("/api/notifications").header("Authorization", agent))
                .andExpect(jsonPath("$.notifications[0].type").value("QUOTE"));
    }

    @Test
    void claimsMustFallInsideThePolicyPeriod() throws Exception {
        String john = login("john.doe@example.com", "client123");
        String policies = send(get("/api/policies"), john, null, 200);
        String policyId = com.jayway.jsonpath.JsonPath.read(policies, "$.policies[0].id");
        for (String date : new String[] {"1999-01-01", "2999-01-01"}) {
            send(post("/api/claims"), john, "{\"policyId\":\"" + policyId + "\",\"incidentDate\":\"" + date
                    + "\",\"incidentLocation\":\"Austin\",\"description\":\"Outside the covered period\"}", 400);
        }
    }

    @Test
    void cardsFilesFavoritesAndResetLinksAreSaved() throws Exception {
        String john = login("john.doe@example.com", "client123");
        String card = json.readTree(send(post("/api/payments/methods"), john,
                "{\"nickname\":\"Visa\",\"lastFour\":\"4242\",\"expiryMonth\":1,\"expiryYear\":2030}", 201))
                .get("method").get("id").asString();
        send(post("/api/payments/methods"), john,
                "{\"nickname\":\"x\",\"lastFour\":\"4242424242424242\",\"expiryMonth\":1,\"expiryYear\":2030}", 400);
        mvc.perform(delete("/api/payments/methods/" + card).header("Authorization", john)).andExpect(status().isOk());

        String uploaded = mvc.perform(multipart("/api/documents/upload")
                        .file(new MockMultipartFile("file", "a.pdf", "application/pdf", "%PDF".getBytes()))
                        .param("documentType", "OTHER").header("Authorization", john))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String id = json.readTree(uploaded).get("document").get("id").asString();
        mvc.perform(get("/api/documents/" + id + "/file").header("Authorization", john))
                .andExpect(status().isOk());
        mvc.perform(get("/api/documents/" + id + "/file")
                .header("Authorization", login("client@assureme.com", "client123"))).andExpect(status().isNotFound());
        send(put("/api/documents/" + id + "/favorite"), john, "{\"favorite\":true}", 200);

        mvc.perform(post("/api/auth/reset-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"a.1.b\",\"password\":\"Password123\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void messagesPreferencesAndPaymentsAreApplied() throws Exception {
        String john = login("john.doe@example.com", "client123");
        String claimId = json.readTree(send(get("/api/claims"), john, null, 200))
                .get("claims").get(0).get("id").asString();
        send(post("/api/conversations/" + claimId), john, "{\"content\":\"Hello\"}", 200);
        send(get("/api/conversations/" + claimId), login("adjuster@assureme.com", "adjuster123"), null, 200);
        send(get("/api/conversations/" + claimId), login("client@assureme.com", "client123"), null, 404);
        send(put("/api/users/preferences"), john, "{\"emailOff\":[\"CLAIM\",\"bogus\"]}", 200);
        send(get("/api/auth/mfa"), john, null, 200);
        send(get("/api/payments/config"), john, null, 200);
    }
}
