import type { Course } from '../types/lms';

export const MOCK_COURSES: Course[] = [
  {
    id: 'course-1',
    slug: 'fullstack-systems-architecture',
    title: 'Full-Stack Systems & Production Architecture',
    subtitle:
      'Design resilient APIs, multi-tenant Postgres schemas, background queues, and zero-downtime deployments from first principles.',
    category: 'Engineering',
    level: 'Intermediate',
    coverImage: '/images/course-arch.jpg',
    instructor: {
      name: 'Rohan Deshmukh',
      role: 'Principal Systems Architect',
      bio: '12+ years building distributed payment and learning platforms across India and Europe.',
      initials: 'RD',
    },
    selfPacedPrice: 149,
    cohortPrice: 349,
    nextCohortDate: 'Jan 19, 2027',
    cohortSeatsLeft: 7,
    totalHours: 18.5,
    rating: 4.9,
    enrolledCount: 842,
    highlights: [
      'Weekly live architecture critique & system design office hours',
      'Production-ready Postgres RLS & multi-tenant starter templates',
      'Real-world load testing & observability walkthroughs',
      'Verified completion certificate & peer cohort Slack',
    ],
    modules: [
      {
        id: 'm-1-1',
        title: 'Module 1: Domain Modeling & Postgres Foundations',
        description: 'Structuring schemas, row-level security, and predictable migrations.',
        lessons: [
          {
            id: 'l-1-1-1',
            title: 'Designing Multi-Tenant Schemas Without Pain',
            durationMinutes: 22,
            type: 'video',
            isFreePreview: true,
            summary:
              'Learn how to isolate tenant data cleanly using composite keys, Postgres Row-Level Security (RLS), and indexed foreign keys.',
            keyTakeaways: [
              'Always include tenant_id in composite indexes for high-cardinality queries.',
              'Enforce authorization at the database layer using RLS policies.',
              'Separate immutable audit logs from mutable state tables.',
            ],
            transcript:
              'Welcome to Module 1. When engineers start building a SaaS or LMS, the first mistake is treating authorization purely as an application-layer middleware check. In this session, we model organizations, cohorts, and enrollments directly in Postgres with clean RLS policies...',
          },
          {
            id: 'l-1-1-2',
            title: 'Zero-Downtime Migrations & Backfills',
            durationMinutes: 18,
            type: 'video',
            summary:
              'Use the expand-and-contract pattern to evolve production schemas while keeping active traffic error-free.',
            keyTakeaways: [
              'Never drop or rename a live column in a single deployment.',
              'Run batched backfills with idempotent checkpoints.',
              'Validate constraints NOT VALID first, then validate concurrently.',
            ],
            transcript:
              'Schema changes are the #1 cause of self-inflicted outages. Today we walk through the four-step expand-and-contract workflow so your API servers and database stay backward-compatible during rolling deploys...',
          },
        ],
      },
      {
        id: 'm-1-2',
        title: 'Module 2: Async Jobs, Webhooks & Idempotency',
        description: 'Handling Stripe webhooks, email queues, and retries reliably.',
        lessons: [
          {
            id: 'l-1-2-1',
            title: 'Idempotent Checkout & Webhook Handlers',
            durationMinutes: 26,
            type: 'workshop',
            summary:
              'Build a webhook processor that never double-enrolls a student even under network retries or out-of-order delivery.',
            keyTakeaways: [
              'Store provider event IDs in a unique constraint table before processing.',
              'Verify webhook signatures using raw request buffers.',
              'Decouple heavy post-purchase work (PDF receipts, emails) into a queue.',
            ],
            transcript:
              'Payment webhooks will arrive out of order and sometimes twice. Let us build an idempotency ledger in Postgres that guarantees every enrollment is created exactly once...',
          },
          {
            id: 'l-1-2-2',
            title: 'Rate Limiting & Graceful Degradation',
            durationMinutes: 16,
            type: 'reading',
            summary:
              'Protect downstream services with token buckets, circuit breakers, and clear user-facing fallback states.',
            keyTakeaways: [
              'Differentiate between per-user and per-IP rate limits.',
              'Return Retry-After headers on 429 responses.',
            ],
            transcript:
              'In this reading guide, we review sliding-window counters and how to keep your lesson player responsive even if analytics or third-party webhooks are degraded...',
          },
        ],
      },
    ],
  },
  {
    id: 'course-2',
    slug: 'applied-ai-workflows',
    title: 'Applied AI Engineering & Agentic Workflows',
    subtitle:
      'Build reliable LLM pipelines, structured tool-use, RAG evaluation harnesses, and human-in-the-loop interfaces.',
    category: 'AI Systems',
    level: 'All Levels',
    coverImage: '/images/course-ai.jpg',
    instructor: {
      name: 'Meera Krishnan',
      role: 'Staff AI Engineer',
      bio: 'Previously led applied ML product teams; focuses on eval-driven AI engineering.',
      initials: 'MK',
    },
    selfPacedPrice: 129,
    cohortPrice: 299,
    nextCohortDate: 'Feb 2, 2027',
    cohortSeatsLeft: 11,
    totalHours: 14.0,
    rating: 4.95,
    enrolledCount: 1190,
    highlights: [
      '4 hands-on capstone workflows with evaluation rubrics',
      'Live teardown of real production prompt & retrieval failures',
      'Type-safe tool calling & streaming UI patterns in React',
      'Lifetime access to all future model & SDK updates',
    ],
    modules: [
      {
        id: 'm-2-1',
        title: 'Module 1: Structured Outputs & Reliable Tool Use',
        description: 'Moving beyond fragile prompt engineering to typed contracts.',
        lessons: [
          {
            id: 'l-2-1-1',
            title: 'Schema-First Prompting & Validation',
            durationMinutes: 20,
            type: 'video',
            isFreePreview: true,
            summary:
              'Enforce strict JSON schemas, handle partial streaming states, and recover gracefully from model validation errors.',
            keyTakeaways: [
              'Treat LLM calls like untrusted external APIs with runtime schema validation.',
              'Use repair loops sparingly and log every schema mismatch.',
            ],
            transcript:
              'Welcome! The difference between a weekend AI demo and a product customers trust is deterministic contracts around non-deterministic models...',
          },
          {
            id: 'l-2-1-2',
            title: 'Building an Eval Harness in 60 Lines',
            durationMinutes: 24,
            type: 'workshop',
            summary:
              'Create a repeatable golden dataset and automated scoring script before changing a single prompt.',
            keyTakeaways: [
              'Separate deterministic assertions from LLM-as-judge rubrics.',
              'Track latency and token cost alongside accuracy.',
            ],
            transcript:
              'Before we tune any prompt or swap models, we need a compass. Let us build a lightweight TypeScript eval runner that tests 30 real edge cases...',
          },
        ],
      },
      {
        id: 'm-2-2',
        title: 'Module 2: Retrieval, Grounding & Citations',
        description: 'Hybrid search, chunking strategies, and verifiable answers.',
        lessons: [
          {
            id: 'l-2-2-1',
            title: 'Hybrid Search: BM25 + Vector Reranking',
            durationMinutes: 21,
            type: 'video',
            summary:
              'Combine keyword precision with semantic recall so technical queries never miss exact identifiers.',
            keyTakeaways: [
              'Pure vector search struggles with SKUs, error codes, and exact names.',
              'Reciprocal Rank Fusion (RRF) is a simple, strong baseline.',
            ],
            transcript:
              'If your users search for specific API flags or course codes, pure embeddings will disappoint them. Here is how hybrid search solves it cleanly...',
          },
        ],
      },
    ],
  },
  {
    id: 'course-3',
    slug: 'editorial-product-design',
    title: 'Editorial UI & High-Craft Product Design',
    subtitle:
      'Master typographic hierarchy, calm color systems, micro-interactions, and design-to-code handoff in React & Tailwind.',
    category: 'Product Design',
    level: 'All Levels',
    coverImage: '/images/course-design.jpg',
    instructor: {
      name: 'Clara Lindqvist',
      role: 'Design Director',
      bio: 'Crafted design systems for editorial publications and developer tools.',
      initials: 'CL',
    },
    selfPacedPrice: 99,
    cohortPrice: 249,
    nextCohortDate: 'Jan 26, 2027',
    cohortSeatsLeft: 4,
    totalHours: 11.5,
    rating: 4.88,
    enrolledCount: 615,
    highlights: [
      'Live design critiques of your own product or portfolio',
      'Tokenized Figma-to-Tailwind CSS starter kit',
      'Accessible contrast, keyboard navigation & motion principles',
      'Cohort showcase with senior product designers',
    ],
    modules: [
      {
        id: 'm-3-1',
        title: 'Module 1: Typography & Spatial Rhythm',
        description: 'Using scale, measure, and whitespace to create clarity.',
        lessons: [
          {
            id: 'l-3-1-1',
            title: 'Pairing Editorial Serifs with Crisp UI Sans',
            durationMinutes: 19,
            type: 'video',
            isFreePreview: true,
            summary:
              'Learn when expressive display serifs elevate trust and how to anchor dense interfaces with neutral sans-serifs.',
            keyTakeaways: [
              'Keep body measure between 60 and 72 characters for effortless reading.',
              'Use optical tracking adjustments on large headings.',
            ],
            transcript:
              'Great interfaces feel effortless before you even read a word. Today we examine how contrast in scale and typeface personality guides the eye...',
          },
          {
            id: 'l-3-1-2',
            title: 'Calm Surfaces, Borders & Micro-Interactions',
            durationMinutes: 17,
            type: 'reading',
            summary:
              'Replace heavy drop shadows and visual noise with subtle warm borders and purposeful state transitions.',
            keyTakeaways: [
              'Use 1px low-opacity borders before reaching for elevation shadows.',
              'Reserve saturated accent colors for primary actions only.',
            ],
            transcript:
              'When every card shouts for attention, nothing feels important. Let us walk through surface hierarchy and disciplined color tokens...',
          },
        ],
      },
    ],
  },
];
