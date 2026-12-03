# 🍕 TENZA — Intelligent Pizza POS System

**Where culture, technology, and healthy eating meet.**

![Java](https://img.shields.io/badge/Java-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)

## Introduction

TENZA is an intelligent, full-stack pizza point-of-sale application that combines Ethiopian-inspired flavors, customizable meals, and AI-powered nutrition recommendations.

I originally developed TENZA as a Java capstone project to demonstrate object-oriented programming principles. I then expanded it beyond the original requirements into a full-stack application with REST APIs, persistent database storage, artificial intelligence, secure order management, and containerized infrastructure.

My goal was to build more than a traditional pizza ordering system — an application that helps customers make informed food choices while providing businesses with tools to manage their operations.

## The Story Behind TENZA

The name **TENZA** comes from combining two words:

- **Tena (ጤና):** Meaning health in Amharic, an Ethiopian language.
- **Pizza:** A food that brings people together across different cultures.

TENZA represents the connection between health, culture, food, and technology.

The Ethiopian inspiration is reflected in its two signature pizzas:

- **Tibs Supreme:** An Ethiopian-inspired pizza featuring seasoned beef, berbere, mozzarella, red onions, and bell peppers.
- **Tsom Garden:** A plant-based pizza featuring tofu, lentils, chickpeas, and vegetables, with an emphasis on protein and fiber.

TENZA also celebrates Ethiopian coffee culture through traditional coffee offerings.

## Key Features

### Customer Experience

- Fully customizable pizzas
- Signature pizzas, drinks, coffee, and garlic knots
- Dynamic pricing and automatic tax calculations
- AI-powered nutrition recommendations
- Personalized meal suggestions based on dietary goals
- Secure checkout and individual downloadable receipts
- Responsive and interactive user interface

### Admin Dashboard

- Secure administrator authentication
- Complete order history and receipt management
- Sales and revenue analytics
- Tax collection tracking
- Average order value
- Order search and date filtering
- Automatic dashboard refresh

### AI Nutrition Intelligence

- Natural language interaction through a local LLM
- Protein, fiber, calorie, and macronutrient calculations
- Personalized ingredient recommendations
- Dietary preference support
- Deterministic nutrition calculations using USDA-based nutritional data
- Rule-based fallback when the LLM is unavailable

## System Architecture

```text
Customer Website        Admin Dashboard
        |                      |
        +----------+-----------+
                   |
           React + TypeScript
                   |
           Spring Boot REST API
                   |
        +----------+-----------+
        |                      |
    PostgreSQL           Python FastAPI
    Database             AI Nutrition Service
                               |
                         Ollama / Gemma 3
```

The application separates presentation, business logic, persistence, security, and AI services to improve maintainability and scalability.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Java, Spring Boot, REST APIs |
| Database | PostgreSQL, Spring Data JPA, Flyway |
| AI / ML | Python, FastAPI, Ollama, Gemma 3 |
| Security | Spring Security, BCrypt, CSRF Protection |
| Infrastructure | Docker, Docker Compose, Nginx |
| API Documentation | Swagger / OpenAPI |
| Testing | JUnit, Pytest, Vitest |
| Version Control | Git, GitHub |

## Object-Oriented Design

The original Java CLI application demonstrates core and advanced Java concepts:

- Encapsulation
- Abstraction
- Inheritance
- Polymorphism
- Interfaces and abstract classes
- Constructor overloading and chaining
- Advanced enums
- Lambda expressions and Stream API
- Collections and exception handling
- File handling and receipt generation

### Core Class Hierarchy

```text
OrderItem (Interface)
    |
Product (Abstract Class)
    |
    +-- Pizza
    |     |
    |     +-- SignaturePizza
    |
    +-- Drink
    |
    +-- GarlicKnots
```

The system uses interfaces and abstraction to reduce coupling, promote code reuse, and support future extensions without unnecessarily modifying existing business logic.

## Project Structure

```text
TENZA/
├── src/                 # Original Java CLI application
├── backend/             # Spring Boot REST API
├── frontend/            # React customer website and admin dashboard
├── ai-service/          # Python AI nutrition service
├── design/              # Design resources
├── docs/                # Project documentation
├── receipts/            # Local CLI receipt output
├── compose.yaml         # Docker orchestration
├── compose.dev.yaml     # Development environment
├── .env.example         # Environment configuration template
├── pom.xml              # CLI Maven configuration
└── README.md
```
---

*"Life isn't always perfectly round. Neither is handmade pizza. That's what makes both beautiful."*

**Built with curiosity, culture, and code.**
