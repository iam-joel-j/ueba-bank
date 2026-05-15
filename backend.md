# BankGuard AI — Spring Boot Backend

## File: src/main/java/com/bankguard/Application.java
```java
package com.bankguard;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class Application {
    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }
}
```

## File: src/main/java/com/bankguard/model/User.java
```java
package com.bankguard.model;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String username;
    private String fullName;
    private String role;
    private String department;
    private String email;
    private boolean blocked;
    private int riskScore;
    private LocalDateTime lastLogin;
    private LocalDateTime createdAt;
    // getters/setters omitted for brevity
}
```

## File: src/main/java/com/bankguard/model/ActivityLog.java
```java
package com.bankguard.model;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "activity_logs")
public class ActivityLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne @JoinColumn(name = "user_id")
    private User user;
    private String actionType;    // LOGIN, QUERY, DOWNLOAD, EXPORT...
    private String resource;      // table/file accessed
    private String ipAddress;
    private String sessionId;
    private LocalDateTime timestamp;
    private boolean flagged;
    // getters/setters
}
```

## File: src/main/java/com/bankguard/model/Alert.java
```java
package com.bankguard.model;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "alerts")
public class Alert {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne @JoinColumn(name = "user_id")
    private User user;
    private String alertType;    // CRITICAL, HIGH, MEDIUM, LOW
    private String riskLevel;
    private String message;
    private String description;
    private boolean resolved;
    private LocalDateTime createdAt;
    // getters/setters
}
```

## File: src/main/java/com/bankguard/model/Transaction.java
```java
package com.bankguard.model;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "transactions")
public class Transaction {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne @JoinColumn(name = "user_id")
    private User user;
    private BigDecimal amount;
    private String type;           // DEBIT, CREDIT, TRANSFER
    private String beneficiary;
    private String channel;        // NEFT, RTGS, IMPS, UPI
    private boolean flagged;
    private int riskScore;
    private LocalDateTime timestamp;
    // getters/setters
}
```

## File: src/main/java/com/bankguard/model/Honeytoken.java
```java
package com.bankguard.model;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "honeytokens")
public class Honeytoken {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String tokenId;       // e.g. TK-PHANTOM-001
    private String resourceName;
    private String type;          // CUSTOMER_RECORD, LOAN_DOC, ENCRYPTION_KEY
    private boolean triggered;
    @ManyToOne @JoinColumn(name = "accessed_by")
    private User accessedBy;
    private LocalDateTime accessTimestamp;
    private LocalDateTime plantedAt;
    // getters/setters
}
```

## File: src/main/java/com/bankguard/controller/ActivityController.java
```java
package com.bankguard.controller;
import com.bankguard.dto.ActivityIngestionRequest;
import com.bankguard.dto.AnomalyResponse;
import com.bankguard.service.ActivityService;
import com.bankguard.service.MLClientService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/activity")
@CrossOrigin(origins = "*")
public class ActivityController {
    private final ActivityService activityService;
    private final MLClientService mlClientService;

    public ActivityController(ActivityService activityService, MLClientService mlClientService) {
        this.activityService = activityService;
        this.mlClientService = mlClientService;
    }

    @PostMapping("/ingest")
    public ResponseEntity<AnomalyResponse> ingestActivity(@RequestBody ActivityIngestionRequest request) {
        activityService.log(request);
        AnomalyResponse result = mlClientService.detectAnomaly(request);
        if (result.isAnomaly()) {
            activityService.raiseAlert(request, result);
        }
        return ResponseEntity.ok(result);
    }
}
```

## File: src/main/java/com/bankguard/controller/AlertController.java
```java
package com.bankguard.controller;
import com.bankguard.model.Alert;
import com.bankguard.repository.AlertRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/alerts")
@CrossOrigin(origins = "*")
public class AlertController {
    private final AlertRepository alertRepo;
    public AlertController(AlertRepository alertRepo) { this.alertRepo = alertRepo; }

    @GetMapping
    public Page<Alert> getAllAlerts(Pageable pageable) {
        return alertRepo.findAllByOrderByCreatedAtDesc(pageable);
    }

    @GetMapping("/critical")
    public java.util.List<Alert> getCritical() {
        return alertRepo.findByAlertTypeOrderByCreatedAtDesc("CRITICAL");
    }

    @PutMapping("/{id}/resolve")
    public Alert resolve(@PathVariable Long id) {
        Alert a = alertRepo.findById(id).orElseThrow();
        a.setResolved(true);
        return alertRepo.save(a);
    }
}
```

## File: src/main/java/com/bankguard/controller/UserController.java
```java
package com.bankguard.controller;
import com.bankguard.model.User;
import com.bankguard.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
@CrossOrigin(origins = "*")
public class UserController {
    private final UserRepository userRepo;
    public UserController(UserRepository userRepo) { this.userRepo = userRepo; }

    @GetMapping
    public java.util.List<User> all() { return userRepo.findAll(); }

    @GetMapping("/{id}/risk-score")
    public ResponseEntity<?> riskScore(@PathVariable Long id) {
        return userRepo.findById(id)
            .map(u -> ResponseEntity.ok(java.util.Map.of("userId", id, "riskScore", u.getRiskScore())))
            .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/block")
    public ResponseEntity<User> block(@PathVariable Long id) {
        User u = userRepo.findById(id).orElseThrow();
        u.setBlocked(true);
        return ResponseEntity.ok(userRepo.save(u));
    }
}
```

## File: src/main/java/com/bankguard/controller/DashboardController.java
```java
package com.bankguard.controller;
import com.bankguard.repository.*;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/dashboard")
@CrossOrigin(origins = "*")
public class DashboardController {
    private final AlertRepository alertRepo;
    private final UserRepository userRepo;
    private final TransactionRepository txRepo;
    private final HoneytokenRepository htRepo;

    public DashboardController(AlertRepository a, UserRepository u, TransactionRepository t, HoneytokenRepository h) {
        this.alertRepo = a; this.userRepo = u; this.txRepo = t; this.htRepo = h;
    }

    @GetMapping("/analytics")
    public Map<String, Object> analytics() {
        return Map.of(
            "totalUsers", userRepo.count(),
            "blockedUsers", userRepo.countByBlocked(true),
            "criticalAlerts", alertRepo.countByAlertType("CRITICAL"),
            "highAlerts", alertRepo.countByAlertType("HIGH"),
            "totalTransactions", txRepo.count(),
            "flaggedTransactions", txRepo.countByFlagged(true),
            "honeytokensTriggered", htRepo.countByTriggered(true)
        );
    }
}
```

## File: src/main/java/com/bankguard/controller/HoneytokenController.java
```java
package com.bankguard.controller;
import com.bankguard.model.Honeytoken;
import com.bankguard.service.HoneytokenService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/honeytokens")
@CrossOrigin(origins = "*")
public class HoneytokenController {
    private final HoneytokenService honeytokenService;
    public HoneytokenController(HoneytokenService hs) { this.honeytokenService = hs; }

    @GetMapping
    public java.util.List<Honeytoken> all() { return honeytokenService.getAll(); }

    @PostMapping("/trigger")
    public Honeytoken trigger(@RequestBody java.util.Map<String, Object> payload) {
        String tokenId = (String) payload.get("tokenId");
        Long userId = Long.valueOf(payload.get("userId").toString());
        return honeytokenService.triggerHoneytoken(tokenId, userId);
    }
}
```

## File: src/main/java/com/bankguard/service/MLClientService.java
```java
package com.bankguard.service;
import com.bankguard.dto.ActivityIngestionRequest;
import com.bankguard.dto.AnomalyResponse;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

@Service
public class MLClientService {
    private final RestTemplate rest = new RestTemplate();
    private static final String ML_URL = "http://ml-service:8000/detect";

    public AnomalyResponse detectAnomaly(ActivityIngestionRequest req) {
        try {
            return rest.postForObject(ML_URL, req, AnomalyResponse.class);
        } catch (Exception e) {
            // Fallback: rule-based heuristic
            AnomalyResponse fallback = new AnomalyResponse();
            fallback.setRiskScore(req.getHour() < 6 || req.getHour() > 21 ? 75 : 15);
            fallback.setAnomaly(fallback.getRiskScore() > 50);
            fallback.setRiskLevel(fallback.getRiskScore() >= 80 ? "HIGH" : fallback.getRiskScore() >= 50 ? "MEDIUM" : "LOW");
            return fallback;
        }
    }
}
```

## File: src/main/java/com/bankguard/websocket/AlertWebSocketHandler.java
```java
package com.bankguard.websocket;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import java.util.concurrent.CopyOnWriteArrayList;

@Component
public class AlertWebSocketHandler extends TextWebSocketHandler {
    private final CopyOnWriteArrayList<WebSocketSession> sessions = new CopyOnWriteArrayList<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        sessions.add(session);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sessions.remove(session);
    }

    public void broadcast(String message) {
        sessions.forEach(s -> {
            try { s.sendMessage(new TextMessage(message)); }
            catch (Exception ignored) {}
        });
    }
}
```

## File: src/main/resources/application.properties
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/bankguard_db
spring.datasource.username=bankguard
spring.datasource.password=BankGuard@2025
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=false
server.port=8080
ml.service.url=http://ml-service:8000
```

## File: pom.xml (key dependencies)
```xml
<dependencies>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
  </dependency>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-jpa</artifactId>
  </dependency>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-websocket</artifactId>
  </dependency>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-security</artifactId>
  </dependency>
  <dependency>
    <groupId>com.mysql</groupId>
    <artifactId>mysql-connector-j</artifactId>
  </dependency>
  <dependency>
    <groupId>io.jsonwebtoken</groupId>
    <artifactId>jjwt</artifactId>
    <version>0.11.5</version>
  </dependency>
</dependencies>
```

