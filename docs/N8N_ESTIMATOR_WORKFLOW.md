# The n8n workflow for estimates (ready to import)

File: `n8n/civilbridge-agent.workflow.json`. It follows the contract in
[N8N_AGENT_INTEGRATION.md](N8N_AGENT_INTEGRATION.md) and handles both job kinds.

```
Webhook ─► Settings and check ─► accepted? ─► Reply 200 ─► estimate? ─► Estimate (read, quantify, price)
                                    └─► Reply 401                  └──► Chat task (answer)
```

**Estimate** (an Estimator upload): reads the first uploaded plan if it is a PDF or image,
asks Gemini for quantities only, prices every line with *your* rate table (the model never
invents prices), adds contingency, and sends progress then the result back as signed
callbacks. The numbers stay hidden from the client until an expert verifies them.

**Drawings** (only when the client bought the drawings add-on): Gemini decides *which rooms go in
which row and how big each is*; the workflow's own code then does all the geometry and writes a
**DXF** (AutoCAD, ArchiCAD, Revit, LibreCAD) and an **SVG** preview of a concept ground-floor plan.
Because the code draws, the plan is always a clean, non-overlapping rectangle. The files are stored on the
CivilBridge server through `POST /api/agent/files` (signed, only while the job is open, only
dxf/svg/pdf/png/jpg, scripts refused) and appear as downloads on the Results page after expert sign-off.
**Chat task**: indicative answers for AI Studio (prices, estimates, planning). Drawing
requests get a "your expert will prepare these" reply.

## What it does not do yet

- **Only the ground-floor concept plan is drawn.** No doors, windows, elevations, sections, roof, foundation,
  structural or renders - the assigned expert prepares those, and checks the plan. Every drawing is stamped
  "DRAFT - not for construction".
- **No DWG or IFC output.** DXF opens in every CAD tool; DWG and IFC need a converter service.
- **Uploaded files live on the API server's disk.** On Render's free tier that disk is wiped on every redeploy
  or restart, so plans and drawings disappear. Use a Render persistent disk, or move uploads to object storage, before real clients rely on them.
- **CAD uploads (.dwg/.dxf/.ifc) can't be read** - only PDF and images. The result says so and falls back to the written description.
- **The rate table is a placeholder** (first node). Replace it with real supplier prices before trusting any total.

## Set it up (about 15 minutes)

1. **Run n8n.** To test on your computer: `npx n8n` (opens http://localhost:5678). A cloud n8n cannot reach
   `localhost:5000`, so keep n8n local while testing; for production use n8n on a server or your Render API's public URL.
2. **Import:** Workflows ▸ Import from file ▸ `n8n/civilbridge-agent.workflow.json`.
3. **Open the node "1. Settings and check (EDIT ME)"** and fill the four values at the top:
   - `WEBHOOK_SECRET` and `CALLBACK_SECRET` - two different random strings. Make them with
     `node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`.
   - `GEMINI_API_KEY` - a key from https://aistudio.google.com/apikey (use a separate key from the chat one if you can).
   - `GEMINI_MODEL` - leave as is, or use the model that works for you.
4. **Activate** the workflow (switch at the top right) and open the Webhook node: copy the **Production URL**
   (not the Test URL).
5. **server/.env** - put the same two secrets and the URL, then restart the API:
   ```
   AGENT_ENABLED=true
   AGENT_PROVIDER=n8n
   N8N_WEBHOOK_URL=<Production URL>
   N8N_WEBHOOK_SECRET=<WEBHOOK_SECRET>
   N8N_CALLBACK_SECRET=<CALLBACK_SECRET>
   SERVER_URL=http://localhost:5000      # the public https URL in production
   ```
6. **Check:** Admin ▸ Integrations should show the agent as Active. Submit an estimate in the Estimator,
   assign an expert in Admin ▸ Estimates, and watch the job move to *Analysed* with a bill of quantities.

## Tests

`node n8n/test/run-tests.mjs` runs the workflow's real code against a fake Gemini and a fake CivilBridge,
checks every callback signature with Node's crypto, and validates results with the server's own `normalizeResult`.
If you edit anything in `n8n/src/`, run `node n8n/build-workflow.mjs` to regenerate the workflow file, then the tests.
