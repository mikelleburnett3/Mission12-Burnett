# Azure Deployment Guide — Mission 13 Bookstore App

You will deploy two services:
- **Backend** → Azure App Service (Web App) — runs your .NET API
- **Frontend** → Azure Static Web Apps — serves your React build

---

## Part 1 — Git Branch

Before doing anything else, create the Phase 6 branch in your terminal:

```bash
cd /path/to/your/Mission12
git checkout -b phase6
git add -A
git commit -m "Phase 6: Add CRUD endpoints and AdminBooks page"
git push -u origin phase6
```

---

## Part 2 — Deploy the Backend to Azure App Service

### Step 1 — Prepare the database file

The SQLite file lives in the repo root. You need to copy it into the backend folder so it gets included in the publish output:

```bash
cp Bookstore.sqlite backend/Bookstore.sqlite
```

### Step 2 — Publish the backend

```bash
cd backend
dotnet publish -c Release -o publish
```

This creates a `backend/publish/` folder with everything the app needs.

### Step 3 — Create a Web App in Azure Portal

1. Go to https://portal.azure.com and sign in.
2. Click **Create a resource** → search for **Web App** → click **Create**.
3. Fill in:
   - **Subscription**: your subscription
   - **Resource Group**: create new, e.g. `bookstore-rg`
   - **Name**: a unique name like `bookstore-backend-yourname` (this becomes part of the URL)
   - **Publish**: Code
   - **Runtime stack**: .NET 10 (or the latest .NET option available)
   - **Operating System**: Linux
   - **Region**: pick one close to you (e.g. West US 2)
   - **Pricing plan**: Free F1 (for a class project)
4. Click **Review + create**, then **Create**. Wait for deployment to finish.
5. Click **Go to resource** and note your URL: `https://bookstore-backend-yourname.azurewebsites.net`

### Step 4 — Deploy the published files

**Option A — Zip Deploy (easiest)**

```bash
# From inside backend/publish/
cd publish
zip -r ../deploy.zip .
cd ..
az webapp deploy --resource-group bookstore-rg \
                 --name bookstore-backend-yourname \
                 --src-path deploy.zip \
                 --type zip
```

If you don't have the Azure CLI, install it from https://docs.microsoft.com/en-us/cli/azure/install-azure-cli
or use the Azure Portal's **Deployment Center** to drag-and-drop the zip.

**Option B — Drag & Drop in Portal**

1. In the Azure Portal, go to your Web App → **Advanced Tools** → **Go** (opens Kudu).
2. Click **Debug console → CMD**.
3. Navigate to `site/wwwroot`.
4. Drag the contents of your `publish/` folder into the file browser area.

### Step 5 — Verify the backend

Visit:
`https://bookstore-backend-yourname.azurewebsites.net/api/books`

You should see JSON with a list of books.

---

## Part 3 — Deploy the Frontend to Azure Static Web Apps

### Step 1 — Set the production API URL

Copy the example env file and fill in your backend URL:

```bash
cd frontend
cp .env.production.example .env.production
```

Open `.env.production` and replace the placeholder with your real backend URL:

```
VITE_API_BASE_URL=https://bookstore-backend-yourname.azurewebsites.net
```

### Step 2 — Build the frontend

```bash
npm run build
```

This creates a `frontend/dist/` folder.

### Step 3 — Create a Static Web App in Azure Portal

1. In the Azure Portal, click **Create a resource** → search **Static Web App** → **Create**.
2. Fill in:
   - **Resource Group**: same `bookstore-rg`
   - **Name**: e.g. `bookstore-frontend-yourname`
   - **Hosting plan**: Free
   - **Region**: same region as your backend
   - **Deployment source**: choose **Other** (we'll deploy manually)
3. Click **Review + create** → **Create**.
4. Click **Go to resource** and note your URL (shown on the overview page).

### Step 4 — Deploy the frontend files

**Option A — Azure CLI**

```bash
az staticwebapp deploy \
  --name bookstore-frontend-yourname \
  --resource-group bookstore-rg \
  --source frontend/dist \
  --token <your-deployment-token>
```

Find the deployment token in: Azure Portal → your Static Web App → **Manage deployment token**.

**Option B — Azure Static Web Apps CLI (swa)**

```bash
npm install -g @azure/static-web-apps-cli
swa deploy ./frontend/dist \
  --deployment-token <your-deployment-token>
```

**Option C — Azure Portal drag & drop**

1. Go to your Static Web App in the portal.
2. Click **Deployment** → there is no built-in drag & drop for Static Web Apps,
   so use Option A or B, or connect it to your GitHub repo and let it auto-deploy.

**Recommended for class: Connect to GitHub**

1. In the Static Web App resource, click **Deployment** → **GitHub Actions**.
2. Authorize Azure to access your GitHub repo.
3. Select your repo and the `phase6` branch.
4. Set the build details:
   - **App location**: `frontend`
   - **Api location**: (leave blank)
   - **Output location**: `dist`
5. Azure will push a GitHub Actions workflow file to your repo and auto-deploy on every push.

> Note: If using GitHub Actions, you need to add the `VITE_API_BASE_URL` secret to your GitHub repo:
> Repo → **Settings → Secrets and variables → Actions → New repository secret**
> Name: `VITE_API_BASE_URL`
> Value: `https://bookstore-backend-yourname.azurewebsites.net`
> Then update the workflow YAML to pass it during build.

### Step 5 — Verify the frontend

Visit your Static Web App URL, e.g.:
`https://bookstore-frontend-yourname.azurestaticapps.net`

Test that:
- The main book list loads
- `/cart` works
- `/adminbooks` works (you can add, edit, delete books)

---

## Summary of URLs to Submit

| Service | URL |
|---------|-----|
| Frontend (submit this) | `https://bookstore-frontend-yourname.azurestaticapps.net` |
| Backend API | `https://bookstore-backend-yourname.azurewebsites.net` |
| Admin page | `https://bookstore-frontend-yourname.azurestaticapps.net/adminbooks` |

Submit the **frontend** URL to Learning Suite.
