Updating is one command from the repo root: deploy/deploy.sh.

It runs these steps:

1. Applies the base infrastructure.
2. Builds and pushes new api, worker and web images. They're tagged with the current git short hash, so each release gets a distinct tag.
3. Runs the database migration job and waits for it to finish. This happens before the new revisions get traffic.
4. Applies Terraform to roll out the new Cloud Run revisions, the load balancer and the scheduler.

Typical update flow

git commit -am "my change"     # the image tag comes from the commit hash
deploy/deploy.sh

Commit first. If you deploy with uncommitted changes, they still get built, but the tag is the previous commit's hash. Cloud Run may then not see a new image tag and won't roll out a new revision. You can pass an explicit tag instead: deploy/deploy.sh v2.

Config-only changes (a new secret, an env var, the SMTP key) go in terraform.tfvars, then run deploy/deploy.sh again. Everything you commented out in the tfvars, such as the Stripe webhook secret after the first deploy, is handled the same way.

Notes

- Rollback: deploy an older tag with deploy/deploy.sh <old-hash>, or shift traffic to a previous revision in the Cloud Run console. Migrations don't roll back, so keep schema changes backwards-compatible.
- Terraform state is local. Anyone else who deploys, or you from another laptop, needs the same state. Add the GCS backend (in your checklist) before that happens.
- No CI/CD yet. Every deploy is manual from your machine. A GitHub Actions or Cloud Build trigger would later run this script on each push to master.
- Your current branch is backup. The script builds whatever is checked out, so make sure you deploy from the branch you intend to.