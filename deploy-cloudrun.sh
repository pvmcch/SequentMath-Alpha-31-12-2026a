#!/usr/bin/env bash
set -euo pipefail

# Deploy SequentMath to Google Cloud Run in Open Testing Mode
# (public HTTPS URL, no Google login or researcher access key required).
#
# Usage:
#   ./deploy-cloudrun.sh
#   PROJECT_ID=my-gcp-project REGION=europe-west2 ./deploy-cloudrun.sh
#   GEMINI_API_KEY="AIza..." ./deploy-cloudrun.sh

PROJECT_ID="${PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}"
REGION="${REGION:-europe-west2}"
SERVICE_NAME="${SERVICE_NAME:-sequentmath}"
GEMINI_API_KEY="${GEMINI_API_KEY:-}"

if [[ -z "${PROJECT_ID}" || "${PROJECT_ID}" == "(unset)" ]]; then
  echo "Error: No Google Cloud project configured."
  echo "Run: gcloud config set project <YOUR_PROJECT_ID>"
  echo "Or pass: PROJECT_ID=<YOUR_PROJECT_ID> ./deploy-cloudrun.sh"
  exit 1
fi

BUCKET_NAME="${PROJECT_ID}-${SERVICE_NAME}-data"

echo "==> Deploying ${SERVICE_NAME} (Open Testing Mode) to project '${PROJECT_ID}' in '${REGION}'"

echo "==> 1/5 Enabling required Google Cloud APIs..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  --project="${PROJECT_ID}"

echo "==> 2/5 Ensuring Cloud Storage bucket exists for persistent state (gs://${BUCKET_NAME})..."
if ! gcloud storage buckets describe "gs://${BUCKET_NAME}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gcloud storage buckets create "gs://${BUCKET_NAME}" \
    --project="${PROJECT_ID}" \
    --location="${REGION}" \
    --uniform-bucket-level-access
else
  echo "    Bucket gs://${BUCKET_NAME} already exists; reusing."
fi

create_secret_if_missing() {
  local name="$1"
  local value="$2"
  if ! gcloud secrets describe "${name}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
    printf '%s' "${value}" | gcloud secrets create "${name}" \
      --project="${PROJECT_ID}" \
      --replication-policy="automatic" \
      --data-file=-
    return 0
  else
    echo "    Secret '${name}' already exists; keeping existing value."
    return 1
  fi
}

echo "==> 3/5 Creating Secret Manager secrets (if not already present)..."
create_secret_if_missing "sequent-session-secret" "$(openssl rand -hex 32)" || true
create_secret_if_missing "sequent-ledger-key" "$(openssl rand -hex 32)" || true

SECRETS_ARG="SESSION_SECRET=sequent-session-secret:latest,SEQUENT_LEDGER_KEY=sequent-ledger-key:latest"

if [[ -n "${GEMINI_API_KEY}" ]]; then
  if ! gcloud secrets describe "sequent-gemini-api-key" --project="${PROJECT_ID}" >/dev/null 2>&1; then
    create_secret_if_missing "sequent-gemini-api-key" "${GEMINI_API_KEY}" || true
  else
    printf '%s' "${GEMINI_API_KEY}" | gcloud secrets versions add "sequent-gemini-api-key" \
      --project="${PROJECT_ID}" --data-file=-
    echo "    Added new version to existing secret 'sequent-gemini-api-key'."
  fi
fi

if gcloud secrets describe "sequent-gemini-api-key" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  SECRETS_ARG="${SECRETS_ARG},GEMINI_API_KEY=sequent-gemini-api-key:latest"
else
  echo "    Note: GEMINI_API_KEY not provided; deploying without Gemini API secret (heuristic attention still works)."
fi

echo "==> 4/5 Granting Cloud Run runtime service account access to secrets and storage..."
PROJECT_NUMBER=$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')
RUNTIME_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"

for secret_name in sequent-session-secret sequent-ledger-key; do
  gcloud secrets add-iam-policy-binding "${secret_name}" \
    --project="${PROJECT_ID}" \
    --member="serviceAccount:${RUNTIME_SA}" \
    --role="roles/secretmanager.secretAccessor" \
    --quiet >/dev/null
done

if gcloud secrets describe "sequent-gemini-api-key" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gcloud secrets add-iam-policy-binding "sequent-gemini-api-key" \
    --project="${PROJECT_ID}" \
    --member="serviceAccount:${RUNTIME_SA}" \
    --role="roles/secretmanager.secretAccessor" \
    --quiet >/dev/null
fi

gcloud storage buckets add-iam-policy-binding "gs://${BUCKET_NAME}" \
  --member="serviceAccount:${RUNTIME_SA}" \
  --role="roles/storage.objectAdmin" \
  --quiet >/dev/null

echo "==> 5/5 Building and deploying to Cloud Run (public open-testing URL)..."
gcloud run deploy "${SERVICE_NAME}" \
  --project="${PROJECT_ID}" \
  --source="." \
  --region="${REGION}" \
  --allow-unauthenticated \
  --max-instances=1 \
  --session-affinity \
  --timeout=3600 \
  --set-env-vars="NODE_ENV=production,HOST=0.0.0.0,SEQUENT_OPEN_TESTING=true" \
  --set-secrets="${SECRETS_ARG}" \
  --add-volume="name=sequent-data,type=cloud-storage,bucket=${BUCKET_NAME}" \
  --add-volume-mount="volume=sequent-data,mount-path=/app/server/data"

SERVICE_URL=$(gcloud run services describe "${SERVICE_NAME}" \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --format='value(status.url)')

echo ""
echo "============================================================"
echo "SequentMath (Open Testing Edition) deployed successfully!"
echo "Public Testing URL: ${SERVICE_URL}"
echo "Anyone with this link can open the app and switch researcher"
echo "personas without a Google login or access key."
echo "============================================================"
