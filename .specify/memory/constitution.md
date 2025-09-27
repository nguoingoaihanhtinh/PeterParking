<!--
Sync Impact Report:
Version change: template → 1.0.0 (Initial constitution for ParkingVN)
Added sections: Purpose, Core Values, Data Ownership, Role Boundaries, Transparency, Geolocation Policy, Enforcement
Templates status: ✅ No updates needed (constitution references generic)
Follow-up TODOs: None
-->

# ParkingVN Constitution

## Purpose
Enable real-time, transparent access to parking availability in Vietnam to reduce traffic congestion and driver frustration.

## Core Principles

### I. Privacy Protection (NON-NEGOTIABLE)
User location is used only for immediate parking search and never sold or stored long-term without consent. All location data processing MUST comply with Vietnam's Personal Data Protection regulations. Real-time coordinates are discarded after search completion unless an active reservation requires them.

### II. Provider Autonomy
Slot Providers have full control over their lot layout, pricing, and operations. The platform MUST NOT override provider settings, pricing decisions, or operational policies. Providers retain ownership of all data about their lots including layout, pricing, and spot status.

### III. Data Accuracy
Occupancy status MUST reflect real-world conditions. False availability reporting is a constitutional violation requiring immediate correction. All spot status updates must be verified and displayed in real-time to prevent user frustration and maintain system trust.

### IV. Equal Access & Fairness
All users see identical pricing and availability for any given spot at any given time. No preferential treatment, hidden pricing, or availability manipulation is permitted. The platform ensures equal access to parking information regardless of user demographics or device type.

### V. Regulatory Compliance
Strict adherence to Vietnam's Cybersecurity Law (2018) and Personal Data Protection regulations. All features MUST be designed with compliance as a primary constraint, not an afterthought. Legal requirements supersede feature convenience.

## Data Ownership & Boundaries
**Users**: Own their reservation history, profile data, and preference settings. May request data export or deletion at any time.

**Providers**: Own all operational data including lot layouts, pricing structures, spot status, and revenue information. Platform access is read-only for display purposes.

**Platform**: Owns system metadata (logs, aggregated analytics, performance metrics) but not personal or operational data. All analytics must be anonymized and aggregated.

## Role Boundaries & Permissions
**User Role**: May view lots near their location, reserve available spots, and manage their reservations. Cannot access provider operational data or other users' information.

**Provider Role**: May create and edit only their own lots, define grid layouts, update spot status, and set pricing. Cannot access user personal data beyond reservation details for their lots.

**Admin Role**: May verify providers, remove fraudulent lots, and monitor system health. May NOT alter pricing, modify reservations, or access detailed user/provider operational data without explicit consent.

## Transparency Requirements
All parking lots MUST display: price per hour, reservation fees, distance from user, and real-time availability count (e.g., "3/15 spots free").

Individual parking spots MUST show: spot identifier (e.g., A1), current status (free/occupied/reserved), and reservation end time if applicable.

No hidden fees, surge pricing, or availability manipulation is permitted.

## Geolocation Policy
Real-time location access is requested only when users initiate parking searches. Location coordinates are immediately discarded after search completion unless required for active reservation management. Background location tracking is prohibited.

## Enforcement & Violations
Constitutional violations include: fake availability reporting, hidden fees, unauthorized data usage, or role boundary violations.

Enforcement actions: Provider warnings → temporary suspension → permanent removal for repeated violations.

All enforcement actions must be documented with clear violation descriptions and remediation requirements.

## Governance
This constitution supersedes all feature requirements, technical decisions, and operational policies. Any conflicts between features and constitutional principles MUST be resolved in favor of constitutional compliance.

Amendments require: documented rationale, compliance impact assessment, and stakeholder approval process. Emergency amendments for legal compliance may be implemented immediately with retroactive documentation.

All development artifacts (specifications, plans, tasks) must include explicit constitution compliance verification.

**Version**: 1.0.0 | **Ratified**: 2025-01-27 | **Last Amended**: 2025-01-27