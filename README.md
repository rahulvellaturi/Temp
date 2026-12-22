# 🏢 AssureMe Insurance Platform

> Insurance client and admin portals: React, TypeScript and Redux on the front, Java and Spring Boot behind

[![React](https://img.shields.io/badge/React-18.3.1-blue)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://typescriptlang.org/)
[![Redux Toolkit](https://img.shields.io/badge/Redux%20Toolkit-1.9.7-purple)](https://redux-toolkit.js.org/)
[![Java](https://img.shields.io/badge/Java-21-orange)](https://adoptium.net/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4-brightgreen)](https://spring.io/projects/spring-boot)
[![Jest](https://img.shields.io/badge/Testing-Jest-red)](https://jestjs.io/)

## 🎯 **What is AssureMe?**

AssureMe is an **insurance client management system** featuring:

- ✅ **React 18.3.1** with functional components and modern hooks
- ✅ **TypeScript** with 98% type coverage for type safety
- ✅ **Redux Toolkit** for state management with persistence
- ✅ **Java 21 + Spring Boot** backend with a PostgreSQL database
- ✅ **Security**: JWT sign-in, MFA, input validation, rate limiting

## ⚡ **Quick Start**

You need Node.js 18+, a JDK 21+ and PostgreSQL. Maven is not required: the included wrapper fetches it.

```bash
git clone https://github.com/rahulvellaturi/AssureMe_Insurance
cd AssureMe_Insurance
npm install
npm run dev
```

The API runs with the `dev` profile, which connects to
`jdbc:postgresql://localhost:5432/assureme_db` as `username` / `password`. To use something else,
set `DB_URL`, `DB_USERNAME` and `DB_PASSWORD` as environment variables. The tables and demo data
are created on first start, and a database made by the earlier Node/Prisma backend is reused as is.

**Access your app:**
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **API Docs**: http://localhost:5000/api-docs

**Demo logins (dev profile only):**
- **Client**: `john.doe@example.com` / `client123`
- **Admin**: `admin@assureme.com` / `admin123`

**Backend tests:** `npm run test:backend` (starts its own temporary PostgreSQL).

**Production:** do not use the `dev` profile. Set the variables in `backend/.env.example`
(including a `JWT_SECRET` of 32+ characters), then `npm run build:backend` and `npm start`.

**Not implemented yet:** password reset e-mails, a real payment gateway (payments are only recorded),
and applying an approved policy change to the policy. Document upload needs Cloudinary keys.

## 📚 **Complete Documentation**

For comprehensive documentation covering every aspect of the project, see:

### **📖 [ULTIMATE PROJECT GUIDE](ULTIMATE_PROJECT_GUIDE.md)**

Note: the guide predates the Java backend, so its backend, database and deployment sections are out of date. The frontend material still applies.

The guide includes:
- 📋 **Complete Installation Guide** - Step-by-step setup
- 🚀 **Deployment Guide** - Free production deployment
- 🧪 **Testing Implementation** - 90%+ coverage with 2,000+ tests
- 🏭 **Industry Improvements** - Enterprise-grade enhancements
- ♻️ **Code Reusability** - 90% code reduction techniques
- 🔧 **Troubleshooting** - Common issues and solutions
- 🛠️ **Development Commands** - All necessary commands

## 🏆 **Key Features**

### **Client Portal**
- 📋 Policy management and viewing
- 🏥 Claims submission and tracking  
- 💳 Payment processing and history
- 📄 Document management and storage
- 👤 Profile and account management

### **Admin Dashboard**
- 👥 User management and administration
- 📊 Analytics and reporting
- ⚙️ System configuration
- 🔍 Audit logs and monitoring
- 💼 Policy administration

## 🛠️ **Technology Stack**

### **Frontend**
- **React 18.3.1** - Modern functional components
- **TypeScript** - Type-safe development
- **Redux Toolkit** - State management
- **Tailwind CSS** - Responsive styling
- **React Testing Library** - Component testing

### **Backend**
- **Java 21 + Spring Boot** - REST API
- **Spring Security** - JWT authentication and roles
- **Spring Data JPA + Flyway** - Database access and migrations
- **PostgreSQL** - Database
- **JUnit** - Testing

## 🤝 **Contributing**

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Make changes with tests
4. Run quality checks: `npm test && npm run test:backend`
5. Commit: `git commit -m 'Add amazing feature'`
6. Push: `git push origin feature/amazing-feature`
7. Create Pull Request

## 📞 **Support**

- 📖 **Documentation**: [Ultimate Project Guide](ULTIMATE_PROJECT_GUIDE.md)
- 🐛 **Issues**: [GitHub Issues](https://github.com/rahulvellaturi/AssureMe_Insurance/issues)
- 💬 **Discussions**: [GitHub Discussions](https://github.com/rahulvellaturi/AssureMe_Insurance/discussions)

## 📄 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

**🎉 Ready to build enterprise insurance solutions? [Get started now!](ULTIMATE_PROJECT_GUIDE.md)**