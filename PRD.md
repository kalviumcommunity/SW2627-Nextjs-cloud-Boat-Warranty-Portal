📄 Product Requirements Document (PRD)

BOAT Warranty Hub

Version: 1.0Project: Full-Stack Product Development (Sprint 1)Duration: 20 Working DaysTeam Size: 2 Members

Table of Contents

Executive Summary

Business Problem

Stakeholders

Business Impact

Vision & Objectives

Dataset

KPIs

User Stories

Scope

Features

Requirements

Website Structure

Technology Stack

Database Design

API Overview

Workflow

Security

Risks

Timeline

Future Scope

Validation Checklist

1. Executive Summary

BOAT Warranty Hub is a centralized warranty management platform that enables customers to verify product warranties using a serial number, view repair history, and download warranty PDFs. Administrators manage products, repair records, and warranty documents through a secure dashboard.

The project digitizes warranty verification, reduces manual support effort, and provides a faster, transparent customer experience.

2. Business Problem

Problem Statement

Customers currently rely on invoices and customer support to verify warranties, resulting in delays and additional manual work.

Primary Users

BOAT Customers

Customer Support Executives

Warranty Administrators

Project Assumptions

Manual verification requires 5–10 minutes per request.

Warranty-related queries are frequent.

Lost invoices delay verification.

A self-service portal reduces manual verification effort.

Note: These are project assumptions for the MVP and not official BOAT metrics.

Success Criteria

Within 30 days:

≥85% warranty lookups completed without support.

Lookup response ≤2 seconds.

≥95% successful warranty PDF downloads.

≥70% reduction in manual verification effort.

3. Stakeholders

Stakeholder

Responsibility

Customers

Search warranty, download PDF, view repairs

Customer Support

Assist unresolved warranty requests

Administrators

Manage products, repairs, warranty PDFs, and system data

4. Business Impact

Operational

Faster warranty verification

Centralized warranty management

Reduced manual workload

Business

Lower support costs

Improved customer satisfaction

Better record management

Customer Experience

Instant warranty lookup

Transparent repair history

Easy document access

5. Vision & Objectives

Vision

Build a secure, modern warranty platform that allows customers to independently verify warranties while providing administrators with efficient management tools.

Objectives

Customer

Verify warranty instantly

Download warranty PDF

View repair history

Business

Digitize warranty management

Centralize product records

Improve operational efficiency

6. Dataset

Source

PostgreSQL

Owner

Warranty Administration

ORM

Prisma

Tables

Users

Products

Warranty

RepairHistory

Key Fields

serialNumber

purchaseDate

warrantyExpiry

warrantyPdfUrl

repairDate

repairStatus

Data Quality

Unique serial numbers

Foreign key constraints

Zod validation

Real-time CRUD updates

7. KPI & Success Metrics

KPI

Target

Timeline

Lookup Response

≤2 sec

Launch

Warranty Search Success

≥95%

30 Days

Manual Verification Reduction

≥70%

30 Days

PDF Download Success

≥99%

Launch

Admin CRUD Accuracy

100%

Continuous

8. User Stories

Customer

US-01: As a customer, I want to search using my serial number so that I can verify my warranty.

US-02: As a customer, I want to view repair history so that I know previous service details.

US-03: As a customer, I want to download my warranty PDF so that I always have an official copy.

Administrator

US-04: As an administrator, I want to manage product records so that warranty information remains accurate.

US-05: As an administrator, I want to upload warranty PDFs so that customers can download them.

US-06: As an administrator, I want to maintain repair history so that product information remains up to date.

9. Product Scope

✅ In Scope

Customer

Warranty Lookup

Product Details

Repair History

Warranty PDF Download

FAQ

Contact Page

Administrator

Login

Dashboard

Product CRUD

Repair CRUD

PDF Upload

RBAC

❌ Out of Scope

Customer Accounts

QR Code Lookup

AI Chatbot

Mobile App

Email Notifications

Warranty Extension

10. Product Features

Feature

Description

Home

Landing page with warranty search CTA

Warranty Lookup

Search using serial number

Product Details

Warranty and product information

Warranty Status

Active / Expired / Expiring Soon

Repair History

Complete repair timeline

PDF Download

Secure warranty download

Dashboard

Admin overview

Product Management

Product CRUD

Repair Management

Repair CRUD

PDF Upload

Upload warranty documents

Diagnostics & Policy Engine

Automated warranty rule evaluation, telemetry diagnostics, and JavaScript hoisting introspection engine

Responsive UI

Desktop, tablet and mobile support

11. Functional & Non-Functional Requirements

Functional

Validate serial numbers.

Display warranty details.

Display repair history.

Download warranty PDFs.

Authenticate administrators.

Manage products and repairs.

Upload warranty documents.

Non-Functional

Lookup response ≤2 seconds.

Responsive design.

Secure authentication.

Structured logging.

Modular architecture.

Cloud deployment.

Type-safe code.

12. Website Structure

Public Pages

Route

Purpose

/

Home

/about

About BOAT Warranty Hub

/warranty

Warranty Lookup

/product/[serial]

Product Details

/faq

Frequently Asked Questions

/contact

Contact Support

Authentication

Route

Purpose

/login

Administrator Login

Admin Pages

Route

Purpose

/admin

Dashboard

/admin/products

Product Management

/admin/repairs

Repair Management

/admin/upload

Upload Warranty PDFs

13. Technology Stack

Layer

Technology

Purpose

Frontend

Next.js (App Router)

Routing, layouts, Server & Client Components

Language

TypeScript

Type safety

Styling

Tailwind CSS

Responsive modern UI

Database

PostgreSQL

Store users, products, warranty and repair records

ORM

Prisma

Type-safe queries, migrations and relations

Authentication

NextAuth.js

Credentials & Google Authentication

Password Security

bcrypt

Password hashing

Validation

Zod

API & Form validation

Backend

Route Handlers & Server Actions

CRUD APIs & business logic

File Storage

Google Cloud Storage

Store warranty PDFs

File Access

Signed URLs

Secure PDF downloads

Deployment

Vercel

Production hosting

CI/CD

GitHub Actions

Automated build pipeline

Containerization

Docker

Production deployment

Logging

Pino

Structured logging

Version Control

Git & GitHub

Source control

14. Database Overview

Entities

User

id

name

email

password

role

Product

id

serialNumber

name

model

purchaseDate

warrantyExpiry

warrantyPdfUrl

RepairHistory

id

productId

issue

repairDate

status

remarks

Relationships

User
 │
 └── manages
      │
Product
 │
 └── has many
      │
RepairHistory

15. API Overview

Method

Endpoint

Purpose

POST

/api/auth/login

Admin Login

GET

/api/warranty/[serial]

Warranty Lookup

GET

/api/products

Get Products

POST

/api/products

Add Product

PUT

/api/products/[id]

Update Product

DELETE

/api/products/[id]

Delete Product

POST

/api/repairs

Add Repair

PUT

/api/repairs/[id]

Update Repair

DELETE

/api/repairs/[id]

Delete Repair

POST

/api/upload

Upload Warranty PDF

GET

/api/diagnostics/system

System Health & Telemetry Diagnostics

GET

/api/diagnostics/hoisting-engine

JavaScript Hoisting Execution Analysis & Benchmarks

POST

/api/diagnostics/hoisting-engine

Hoisting-Driven Warranty Telemetry Evaluation

GET

/api/diagnostics/rules

Registered Diagnostic Rules

POST

/api/diagnostics/rules

Policy Rule Validation

16. Application Workflow

Customer
   │
   ▼
Enter Serial Number
   │
   ▼
Validate (Zod)
   │
   ▼
Next.js Route Handler
   │
   ▼
Prisma ORM
   │
   ▼
PostgreSQL
   │
   ▼
Warranty + Repairs
   │
   ▼
Signed URL
   │
   ▼
Display Result

Admin Workflow

Login
  │
  ▼
Dashboard
  │
  ├── Products
  ├── Repairs
  └── Upload PDF
        │
        ▼
Google Cloud Storage
        │
        ▼
Update PostgreSQL

17. Security

NextAuth.js Authentication

Google OAuth

JWT Session Management

Middleware Route Protection

Role-Based Access Control (RBAC)

bcrypt Password Hashing

Zod Request Validation

Environment Variables

Google Cloud Signed URLs

Private Cloud Storage

18. Risk Analysis

Risk

Impact

Mitigation

Invalid Serial Numbers

Incorrect lookup

Zod validation & unique constraints

Unauthorized Access

Security issue

NextAuth + RBAC + Middleware

Large PDF Uploads

Slow uploads

File size & type validation

Cloud Storage Failure

Missing PDFs

Retry uploads & metadata backup

Database Failure

Service interruption

PostgreSQL backups

Merge Conflicts

Development delay

GitHub PR workflow

19. Sprint Timeline

Week

Deliverables

Week 1

Setup, Authentication, Database, Home Page

Week 2

Warranty Lookup, Product Module, Admin Dashboard

Week 3

Repair Module, PDF Upload, RBAC, Validation

Week 4

Testing, Docker, GitHub Actions, Cloud Deployment, Documentation

20. Future Scope

Customer Registration

QR Code Warranty Lookup

Email Notifications

Mobile Application

Analytics Dashboard

Multi-language Support

21. Mapping to Sprint Concepts

Area

Concepts Covered

Routing

App Router, Layouts, Route Groups, Dynamic Routes

Rendering

Server Components, Client Components, Loading UI

APIs

Route Handlers, Server Actions, Validation

Database

PostgreSQL, Prisma, Relations, Migrations

Authentication

NextAuth.js, JWT, Middleware, RBAC

Storage

Google Cloud Storage, Signed URLs

Deployment

Docker, Vercel, GitHub Actions

Logging

Pino

Security

bcrypt, Zod, Environment Variables

Core JS & Execution Engine

Function Declaration Hoisting, Variable Hoisting (var vs let/const TDZ), Mutual Recursion, Top-Down Declarative Pipelines, Execution Contexts

22. Implementation Status (Verified against Codebase)

| Requirement / Feature | Status | Evidence |
| --- | --- | --- |
| Multi-layer architecture (UI → API → Service → Repository → Prisma) | Implemented | `app/api/**`, `services/**`, `repositories/**`, `lib/prisma.js` |
| Customer Registration & Credentials Login (NextAuth + bcrypt + Zod) | Implemented | `app/api/auth/register`, `app/api/auth/login`, `lib/auth.js`, `services/auth.service.js` |
| Google OAuth 2.0 Sign-In (linking, forced `USER` role, graceful missing-env) | Implemented (mock-tested; live Google credentials required for E2E) | `lib/auth.js`, `services/auth.service.js`, `app/login/page.jsx`, `.env.example`, `tests/lib/auth.oauth.test.js` |
| Role-Based Authorization (`USER` vs `ADMIN`, handler + middleware + page guards) | Implemented | `middleware.js`, `lib/authz.js`, `app/api/**`, `tests/api/rbac.test.js`, `tests/lib/authz.test.js` |
| Resource Ownership Checks (`Product.userId`) | Implemented (schema + API enforced; owner selector UI not yet added) | `prisma/schema.prisma`, `lib/authz.js`, `tests/api/rbac.test.js` |
| Warranty Lookup & Repair Status Calculation | Implemented | `app/warranty-result/page.jsx`, `app/api/warranty/[serial]/route.js`, `services/warranty.service.js` |
| Product & Repair CRUD APIs | Implemented | `app/api/products/**`, `app/api/repairs/**`, `services/products.service.js`, `services/repair.service.js` |
| Admin Dashboard Stats & Live Repair Notifications | Implemented | `app/admin/page.jsx`, `app/api/dashboard/stats`, `app/api/admin/notifications` |
| Warranty Certificate PDF Upload & Signed URL Download (GCS, 5 MB, `%PDF-` check) | Implemented (mock-tested; live GCP credentials required for E2E) | `lib/storage.js`, `services/upload.service.js`, `app/api/products/[id]/warranty-pdf/route.js`, `tests/api/warranty-pdf.test.js` |
| Diagnostics & Hoisting Rule Execution Engine (ADMIN-only) | Implemented | `services/hoistingDiagnostics.service.js`, `app/api/diagnostics/**`, `tests/api/diagnostics.test.js` |
| Consistent API Error Handling & Validation | Implemented | `lib/errors.js`, `lib/validations.js`, `tests/lib/errors.test.js` |
| Structured Logging (Pino) | Implemented | `lib/logger.js` |
| CI Pipeline (Prisma validate/generate, ESLint, Jest coverage, Next build) | Implemented | `.github/workflows/ci.yml` |
| Forgot Password / Reset Password Backend APIs | Not Implemented (UI pages exist; API routes missing) | `app/forgot-password/page.jsx`, `app/reset-password/page.jsx` |
| Contact Form Backend Persistence / Email Delivery | Not Implemented (UI mocks submission via `setTimeout`; `services/email.service.js` unused) | `app/contact/page.jsx`, `services/email.service.js` |
| Dedicated `/upload` Page & `/cart` Route | Not Implemented (`/upload` is a stub; `/cart` route does not exist) | `app/upload/page.jsx`, `components/layout/UserNavbar.jsx` |

23. Conclusion

BOAT Warranty Hub provides a centralized warranty verification platform that simplifies warranty lookup, repair tracking, and warranty document management. Built using Next.js, PostgreSQL, Prisma, Google Cloud Platform, and GitHub Actions, the MVP delivers a secure, responsive, and maintainable solution while implementing the required Sprint concepts.