package com.assureme.service;

import java.util.concurrent.CompletableFuture;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/** Sends e-mail through any SMTP server; does nothing until SPRING_MAIL_HOST is set. */
@Slf4j
@Component
class Mailer {
    private final JavaMailSender sender;
    private final String from;

    Mailer(ObjectProvider<JavaMailSender> sender, @Value("${app.mail-from:}") String from) {
        this.sender = sender.getIfAvailable();
        this.from = from;
    }

    boolean enabled() {
        return sender != null;
    }

    /** In the background, so a slow mail server never holds up a request. */
    void send(String to, String subject, String text) {
        if (sender == null) {
            return;
        }
        SimpleMailMessage mail = new SimpleMailMessage();
        if (!from.isBlank()) {
            mail.setFrom(from);
        }
        mail.setTo(to);
        mail.setSubject(subject);
        mail.setText(text);
        CompletableFuture.runAsync(() -> sender.send(mail)).exceptionally(e -> {
            log.warn("E-mail could not be sent: {}", e.getMessage());
            return null;
        });
    }
}
