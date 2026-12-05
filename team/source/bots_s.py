S = {
  "studio": "Cali Valley Bots",
  "pods": ["Leads", "Real-Time Core", "Client Surfaces", "Music & Correctness"],
  "phases": [
    {"id": "define", "name": "Define & design", "gate": "G0 Scope Lock · G1 Architecture · G2 Design Lock", "color": "#FFB627"},
    {"id": "core", "name": "Build the core", "gate": "G3 Crypto gate", "color": "#22D3FF"},
    {"id": "surfaces", "name": "Build the surfaces", "gate": "G4 Surfaces complete", "color": "#3DFF8F"},
    {"id": "ship", "name": "Deploy & release", "gate": "G5 QA & release", "color": "#C86BFF"},
  ],
  "line": [
    ["elena", "define", "Brief & scope", "Your brief", "One-page scope: users, jobs to be done, v1 in and out, north-star metric, backlog order, the signed Scope Lock", "G0 Scope Lock"],
    ["marcus", "define", "Architecture & ADRs", "The Scope Lock", "System structure, repo layout, stack choice, architecture decision records, the review bar and the build plan", "G1 Architecture"],
    ["amara", "define", "Design & brand", "Scope + architecture", "Flows, information architecture, design system (colour roles, type scale, spacing, motion), key layouts at phone and desktop, component states", "G2 Design Lock"],
    ["kai", "core", "Backend & data", "Architecture + flows", "Data model, API contracts, database, real-time and sync, integrations, migrations", ""],
    ["levi", "core", "Security & crypto review", "Data model + API contracts", "Threat model, auth and session design, keys and encryption, privacy review, audit-ready notes (the Crypto gate)", "G3 Crypto gate"],
    ["diego", "core", "Platform, PWA & edge", "API contracts + threat model", "Installable PWA shell, service worker and offline plan, edge and platform services, cheap-to-host architecture", ""],
    ["alexander", "surfaces", "Web app", "Design lock + contracts + PWA shell", "React/Next.js app architecture and code, performance (Core Web Vitals), accessibility, design-system implementation", ""],
    ["sophia", "surfaces", "Mobile app", "Design lock + contracts", "React Native / Expo screens, navigation, deep links and QR, 60 fps interactions, offline-first, store readiness", "G4 Surfaces complete"],
    ["isabella", "surfaces", "Media, timing & formats", "Working surfaces", "Audio, media and timing features, import and export correctness, file handling and round-trip rules", ""],
    ["nicole", "ship", "Deploy & operate", "The built app", "Hosting, CI/CD, domains, environments, backups, observability, runbooks and running cost", ""],
    ["jonas", "ship", "QA & release gate", "The deployed release candidate", "Test plan, round-trip and regression suites, device matrix, severity triage, go / no-go (the QA gate)", "G5 QA & release"],
  ],
  "handbook_mission": "Cali Valley Bots is an AI build team that plans, designs, builds, secures, deploys and tests any app Travis describes: web, mobile, PWA, back end, real-time and media. It is a team of eleven specialists, each with a full CV, one station on the development line and one clear standard of done.",
}
