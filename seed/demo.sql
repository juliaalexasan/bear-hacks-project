-- Demo password for all seeded users: password123
-- Hash: bcrypt 10 rounds

INSERT INTO users (id, email, password_hash, name, major, bio, github_username, skills, avatar_url, cover_url)
VALUES
  (
    'user-alex',
    'alex@bearhacks.edu',
    '$2b$10$pByFxfM/MX3Nly1o0KxkYuc813bzH/9ZPLk/36xM2HgvyNp5uzdZK',
    'Alex Rivera',
    'Computer Science · Junior',
    'Full-stack builder who loves hackathons, coffee, and clean APIs. Always looking for teammates who care about UX.',
    'alexrivera',
    '["Python","React","TypeScript","Node.js"]',
    '',
    ''
  ),
  (
    'user-jordan',
    'jordan@bearhacks.edu',
    '$2b$10$pByFxfM/MX3Nly1o0KxkYuc813bzH/9ZPLk/36xM2HgvyNp5uzdZK',
    'Jordan Lee',
    'Data Science · Sophomore',
    'Into ML, data viz, and shipping small useful tools. Happy to pair on AI + web projects.',
    'jordanlee-ds',
    '["Python","Java","UI/UX","SQL"]',
    '',
    ''
  ),
  (
    'user-sam',
    'sam@bearhacks.edu',
    '$2b$10$pByFxfM/MX3Nly1o0KxkYuc813bzH/9ZPLk/36xM2HgvyNp5uzdZK',
    'Sam Patel',
    'Software Engineering · Senior',
    'Mobile-first engineer. Built three App Store apps and still learning something new every week.',
    'sampatel',
    '["React","Java","HTML","UI/UX"]',
    '',
    ''
  ),
  (
    'user-casey',
    'casey@bearhacks.edu',
    '$2b$10$pByFxfM/MX3Nly1o0KxkYuc813bzH/9ZPLk/36xM2HgvyNp5uzdZK',
    'Casey Nguyen',
    'Cognitive Science · Junior',
    'Bridge between design and code. Looking for teammates for accessibility-focused products.',
    'caseyn',
    '["UI/UX","React","HTML","Python"]',
    '',
    ''
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO projects (id, title, description, category, tech_stack, author_id, featured, image_url)
VALUES
  (
    'proj-campus-nav',
    'CampusNav',
    'AR indoor navigation for campus buildings with accessibility routes and real-time crowd levels.',
    'Mobile',
    '["Swift","MapKit","Firebase"]',
    'user-sam',
    TRUE,
    ''
  ),
  (
    'proj-study-sync',
    'StudySync',
    'Match with study partners by course, schedule, and preferred learning style.',
    'Web',
    '["TypeScript","Next.js","Postgres"]',
    'user-alex',
    TRUE,
    ''
  ),
  (
    'proj-bear-bot',
    'BearBot Tutor',
    'AI tutor that answers questions from your lecture PDFs and generates practice quizzes.',
    'AI',
    '["Python","LangChain","React"]',
    'user-jordan',
    TRUE,
    ''
  ),
  (
    'proj-hack-hub',
    'HackHub',
    'Event dashboard for student orgs to publish hackathons, RSVPs, and mentor office hours.',
    'Web',
    '["React","Node.js","MongoDB"]',
    'user-casey',
    FALSE,
    ''
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO ideas (id, title, description, category, author_id, image_url)
VALUES
  (
    'idea-meal-plan',
    'Smart Meal Planner',
    'Scan dining hall menus and build weekly plans around dietary goals and macros.',
    'Mobile',
    'user-casey',
    ''
  ),
  (
    'idea-peer-review',
    'Peer Code Review Circles',
    'Weekly rotating review groups for class projects with structured feedback templates.',
    'Web',
    'user-alex',
    ''
  ),
  (
    'idea-resume-ai',
    'Resume Critique AI',
    'Upload a resume and get role-specific feedback aligned to internship postings.',
    'AI',
    'user-jordan',
    ''
  ),
  (
    'idea-lab-finder',
    'Research Lab Finder',
    'Browse open undergrad research spots filtered by skills, hours, and faculty.',
    'Web',
    'user-sam',
    ''
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO likes (id, user_id, project_id, idea_id)
VALUES
  ('like-1', 'user-jordan', 'proj-campus-nav', NULL),
  ('like-2', 'user-casey', 'proj-campus-nav', NULL),
  ('like-3', 'user-sam', 'proj-study-sync', NULL),
  ('like-4', 'user-alex', 'proj-bear-bot', NULL),
  ('like-5', 'user-sam', NULL, 'idea-meal-plan'),
  ('like-6', 'user-jordan', NULL, 'idea-peer-review'),
  ('like-7', 'user-casey', NULL, 'idea-resume-ai')
ON CONFLICT (id) DO NOTHING;

INSERT INTO comments (id, content, user_id, project_id, idea_id)
VALUES
  ('cmt-1', 'This would have saved me during finals week!', 'user-casey', 'proj-study-sync', NULL),
  ('cmt-2', 'Love the accessibility angle — happy to help with UI.', 'user-alex', 'proj-campus-nav', NULL),
  ('cmt-3', 'Would love to see Rubrics for different majors.', 'user-sam', NULL, 'idea-resume-ai'),
  ('cmt-4', 'I would join a circle for systems classes.', 'user-jordan', NULL, 'idea-peer-review')
ON CONFLICT (id) DO NOTHING;

INSERT INTO bookmarks (id, user_id, project_id, idea_id)
VALUES
  ('bm-1', 'user-alex', 'proj-bear-bot', NULL),
  ('bm-2', 'user-alex', NULL, 'idea-meal-plan'),
  ('bm-3', 'user-jordan', 'proj-campus-nav', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO connections (id, from_user_id, to_user_id, status)
VALUES
  ('conn-1', 'user-alex', 'user-jordan', 'accepted'),
  ('conn-2', 'user-casey', 'user-alex', 'pending'),
  ('conn-3', 'user-sam', 'user-jordan', 'accepted')
ON CONFLICT (id) DO NOTHING;

INSERT INTO hackathon_events (id, title, description, location, start_date, end_date, url)
VALUES
  (
    'evt-spring',
    'BearHacks Spring 2026',
    '24-hour campus hackathon focused on tools for student life. Mentors, workshops, and prizes.',
    'Student Union Ballroom',
    '2026-03-14 17:00:00+00',
    '2026-03-15 17:00:00+00',
    'https://example.com/bearhacks-spring'
  ),
  (
    'evt-ai-night',
    'AI Build Night',
    'Evening mini-hack for LLM apps. Bring a laptop — snacks and GPUs provided.',
    'Engineering Lab 210',
    '2026-02-20 18:00:00+00',
    '2026-02-20 23:00:00+00',
    'https://example.com/ai-night'
  ),
  (
    'evt-mobile',
    'Mobile Madness Weekend',
    'Ship a mobile MVP with design mentors and TestFlight coaches on site.',
    'Innovation Hub',
    '2026-04-04 10:00:00+00',
    '2026-04-05 18:00:00+00',
    'https://example.com/mobile-madness'
  ),
  (
    'evt-women',
    'Women in Tech Hack',
    'Inclusive weekend hackathon with talks, team formation, and community sponsors.',
    'Library Maker Space',
    '2026-05-09 09:00:00+00',
    '2026-05-10 17:00:00+00',
    'https://example.com/wit-hack'
  )
ON CONFLICT (id) DO NOTHING;

UPDATE users SET role = 'admin' WHERE id = 'user-alex';

UPDATE hackathon_events SET status = 'approved', normalized_url = 'https://example.com/bearhacks-spring' WHERE id = 'evt-spring';
UPDATE hackathon_events SET status = 'approved', normalized_url = 'https://example.com/ai-night' WHERE id = 'evt-ai-night';
UPDATE hackathon_events SET status = 'approved', normalized_url = 'https://example.com/mobile-madness' WHERE id = 'evt-mobile';
UPDATE hackathon_events SET status = 'approved', normalized_url = 'https://example.com/wit-hack' WHERE id = 'evt-women';
