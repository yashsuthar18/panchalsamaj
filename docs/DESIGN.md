# Panchal Samaj — design and content guide

## Direction

A community institution should feel considered and familiar. The new design uses warm paper, deep maroon, quiet rules, real photography slots and an editorial layout. Keep official photographs as the next priority: the current sample images must not be described as actual samaj events.

## Design system

| Purpose | Value |
| --- | --- |
| Page background | `#fbf8f2` |
| Primary brand / buttons | `#632c35` |
| Headings and body | `#282724` |
| Supporting text | `#65625c` |
| Secondary background | `#f0ece4` |
| Restrained brass accents | `#8a682f` |
| Display type | Libre Baskerville, Georgia fallback |
| Body and controls | DM Sans, Arial fallback |
| Content width | 1184px maximum |
| Section spacing | 56px–112px, fluid |
| Body type | 16px base; 14px for supporting paragraphs |
| Main headings | Fluid 30px–44px; hero 44px–70px |
| Touch controls | 44px minimum for navigation and photo controls |
| Form entry text | 16px, including selects on phones |

Use typography, alignment and space to establish hierarchy. Avoid adding gradients, floating badges, arbitrary counters, emoji icons or another card around every paragraph. Keep one primary action per section. Borders are used for separating information; surfaces are limited to meaningful section changes.

## Home page content

1. Clear identity, introduction, photo and primary next step.
2. Quick routes to notices, education and participation.
3. About, community values and purpose.
4. Education, cultural connection and seva as focus areas.
5. Noticeboard with explicit pending states instead of invented dates.
6. Student guidance, facility information and admission status.
7. Committee and verified documents, with honest publication status.
8. Community gallery, filters and photo lightbox.
9. Ways to participate: time, experience and ideas.
10. Common questions covering visitors' practical next steps.
11. Contact and a clearly labelled preview enquiry form.
12. Useful footer links.

There are no nested menus. The photo carousel is manual and supports swipes. The FAQ uses native details/summary controls. The contact form does not submit or store information. There is no API, database, authentication or payment handling.

## Editing

- `data/site.js`: photo captions, focus areas, notices, gallery, FAQs and official contact fields. Keep empty contact fields until confirmed.
- `views/`: section content and structure.
- `public/css/style.css`: theme tokens, typography and responsive layouts.
- `public/js/main.js`: mobile menu, manual carousel, gallery and form preview.
- `public/images/`: replace representative images with official photographs and update their captions and alternative text.

Before public launch, supply the official name/logo, trust introduction, committee details, contact information, actual services, confirmed notices and approved documents. Add testimonials only with authentic approved statements. Do not publish donation or admission payment actions until the organisation confirms the process.

## Research and rationale

- [NN/g: Good Visual Design, Explained](https://www.nngroup.com/articles/good-visual-design/) — consistent type hierarchy, readable line lengths and comfortable leading informed the typography.
- [NN/g: Containers Create Groupings](https://www.nngroup.com/articles/common-region/) — proximity and whitespace reduce the need for excessive containers.
- [W3C: Contrast Minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum) — aim for at least 4.5:1 for ordinary text and 3:1 for large text.
- [W3C: Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow) — preserve content and controls down to 320 CSS pixels without horizontal page scrolling.
- [W3C: Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum) — the standard's minimum target is 24px subject to exceptions; this design uses 44px main controls as a more generous implementation choice.
- [Panchal community organisation profile](https://www.panchalclub.com/org_profile.asp?count=17) — reviewed for community context such as education, cultural life and service. Its history, people, numbers and activities are not attributed to this samaj.

Design values here are project choices, not universal rules or a claim of full WCAG conformance. Browser and automated checks should be supplemented with real content, keyboard use and testing with visitors.

