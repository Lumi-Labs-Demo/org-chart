## Build Org Chart in Notion

Copy this prompt into your coding agent. Fill in **Context** or let the agent ask for the missing details. [View the source repository](https://github.com/Lumi-Labs-Demo/org-chart).

```text
Build and deploy a custom block in Notion. If I haven’t described what to build, ask first.

Context
- Block: Org Chart
- Workspace ID: <your Notion workspace ID>
- Target: <existing custom block or custom page URL>
- Parent for any new databases: <Notion page URL, if needed>

Read all seven steps before starting. Use the repository in Step 7 as the source of truth, not the starter UI. Ask for missing context before making changes.

1. Set up
   Read https://developers.notion.com/custom-blocks/quickstart.
   Install the Notion CLI (ntn) if missing. Otherwise run `ntn update`.

2. Log in to the workspace
   Use `ntn login` with the workspace ID in Context. Confirm the active workspace and use it for every CLI command.

3. Build
   Create a new Worker from the custom template in a fresh directory:
   ntn workers new org-chart --template custom
   cd org-chart
   Read AGENTS.md in both projects. Bring over the repository’s Worker declaration, frontend, assets and required dependencies. Keep the new Worker identity. Never reuse another workspace’s workers.json, IDs, credentials or private data.
   Inspect src/index.ts and the UI for the schema and permissions. Reuse compatible databases I identify. Create any missing databases under the approved parent and bind each key to the correct data source and property IDs. Do not overwrite existing data.

4. Verify locally
   Run the project checks and `ntn workers customblocks dev`. Test the main workflow, empty states and applicable data interactions in the dev shell using local test data.

5. Deploy
   Run `ntn workers deploy` from the new project. Connect the deployed definition to the existing target in Context and attach all required bindings. Preserve unrelated bindings and permissions.

6. Verify deploy
   Read back the deployed definition and instance bindings. Test the main workflow in Notion with the actual data sources. Use disposable records for authorized write tests and remove them afterward. Report the Notion URL, verified behavior and any remaining setup.

7. Build from this repository and verify completeness
   https://github.com/Lumi-Labs-Demo/org-chart
   Confirm the deployed Org Chart matches this repository’s implementation, not the template. Check that all necessary databases and pages are connected. Fix any gaps and repeat verification after changes.
   Required Notion data sources (binding key → database):
   - people → People
   Match property names, types and select options to the code. Create relation targets before wiring relations. Do not assume an external sync is connected.

Guides
SDK: https://developers.notion.com/custom-blocks/overview
Dev shell: https://developers.notion.com/custom-blocks/guides/preview
```

---

# Worker custom block: Org chart

**TL;DR:** A tree org chart rendered inside a Notion page from a People
database with a self-referencing "Reports to" relation. Cards show avatar,
name, and role; teams collapse; search jumps straight to a person.

## Quickstart

From the repository root:

```zsh
npm install --global ntn
cd workers/custom-blocks/org-chart
npm install
npm run check
npm test
ntn login
ntn workers deploy --name org-chart
```

In Notion, insert the custom block into a page and map its `people` data
source to a database with the schema below. The block shows a sample org and a
setup hint until the data source is bound.

## Database

One data source, semantic key `people` ("People"):

| Property    | Type      | Meaning                                          |
| ----------- | --------- | ------------------------------------------------ |
| `name`      | title     | The person's name                                |
| `role`      | rich_text | Role line shown under the name                   |
| `reportsTo` | relation  | The person's manager (relation to this database) |

Reports are derived by inverting `reportsTo` across all rows — no reverse
relation property is required. People without a manager are roots; multiple
roots render side by side. Cycles, self-references, and manager pointers to
missing rows are broken gracefully and rendered as extra roots. Page icons are
used as avatars when present, with initials on a stable per-person tint
otherwise.

## Interactions

- **Collapse** a subtree with the count pill under a card.
- **Hover or select** a card to highlight its reporting chain to the root;
  selection adds a quiet footer line ("3 direct · 11 total").
- **Search** with the floating input (`/` focuses, `Esc` clears). Choosing a
  match expands collapsed ancestors and pans to the person.
- **Pan** by dragging, **zoom** with the wheel or the controls in six readable
  steps (75–140%), and **zoom-to-fit** with the fit control.

## Local development

The view renders standalone with a seeded 12-person org, no Notion host
required:

```zsh
cd blocks/org-chart
npx vite
```

Open `http://localhost:5173/?mock=1`. Harness parameters: `theme=dark`, plus
scenario switches for `loading`, `unbound`, `empty`, `single`, `cycle`, and
`big` (121-person) datasets.

## Project structure

```text
src/
  index.ts       Worker definition and the people data-source schema
blocks/org-chart/
  src/
    OrgChart.tsx        Viewport, cards, connectors, search, selection
    tree.ts             Tidy-tree layout (Reingold–Tilford-style) and forest building
    useNotionPeople.ts  Real data layer (rows + lazy icon resolution)
    mockData.ts         Seeded orgs for standalone development
```

## Limitations

- Avatar resolution issues one `pages.get` per row (fine at org scale; rows
  cap at 999).
- Search matches name and role substrings only.
- Collapse state lives in the session; it isn't persisted to the block.
