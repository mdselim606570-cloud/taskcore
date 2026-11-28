---
title: Setup Commands
summary: Onboard, run, doctor, and configure
---

Instance setup and diagnostics commands.

## `khulnasoft run`

One-command bootstrap and start:

```sh
pnpm khulnasoft run
```

Does:

1. Auto-onboards if config is missing
2. Runs `khulnasoft doctor` with repair enabled
3. Starts the server when checks pass

Choose a specific instance:

```sh
npx khulnasoft run --instance dev
```

## `khulnasoft onboard`

Interactive first-time setup:

```sh
pnpm khulnasoft onboard
```

If Taskcore is already configured, rerunning `onboard` keeps the existing config in place. Use `khulnasoft configure` to change settings on an existing install.

First prompt:

1. `Quickstart` (recommended): local defaults (embedded database, no LLM provider, local disk storage, default secrets)
2. `Advanced setup`: full interactive configuration

Start immediately after onboarding:

```sh
pnpm khulnasoft onboard --run
```

Quickstart defaults + immediate start:

```sh
pnpm khulnasoft onboard --yes
```

When onboarding starts Taskcore from an interactive terminal, it opens the
onboarding page in your browser once. Non-interactive terminals stay silent.
Suppress browser opening explicitly for headless or automated runs with either
environment variable:

```sh
TASKCORE_NO_BROWSER=1 pnpm khulnasoft onboard --yes
TASKCORE_OPEN_ON_LISTEN=false pnpm khulnasoft onboard --yes
```

On an existing install, `--yes` now preserves the current config and just starts Taskcore with that setup.

## `khulnasoft doctor`

Health checks with optional auto-repair:

```sh
pnpm khulnasoft doctor
pnpm khulnasoft doctor --repair
```

Validates:

- Server configuration
- Database connectivity
- Secrets adapter configuration, including AWS Secrets Manager non-secret env
  config when selected
- Storage configuration
- Missing key files

## `khulnasoft configure`

Update configuration sections:

```sh
pnpm khulnasoft configure --section server
pnpm khulnasoft configure --section secrets
pnpm khulnasoft configure --section storage
```

`--section secrets` updates the deployment-level provider used as the fallback
for secrets that do not target a specific company vault. Per-company provider
vaults (named instances, default vault selection, multiple vaults per provider,
coming-soon GCP/Vault) live in the board UI under
`Company Settings → Secrets → Provider vaults` and the
`/api/companies/{companyId}/secret-provider-configs` API.

## `khulnasoft env`

Show resolved environment configuration:

```sh
pnpm khulnasoft env
```

This now includes bind-oriented deployment settings such as `TASKCORE_BIND` and `TASKCORE_BIND_HOST` when configured.

## `khulnasoft allowed-hostname`

Allow a private hostname for authenticated/private mode:

```sh
npx khulnasoft allowed-hostname my-tailscale-host
```

## Local Storage Paths

| Data | Default Path |
|------|-------------|
| Config | `~/.taskcore/instances/default/config.json` |
| Database | `~/.taskcore/instances/default/db` |
| Logs | `~/.taskcore/instances/default/logs` |
| Storage | `~/.taskcore/instances/default/data/storage` |
| Secrets key | `~/.taskcore/instances/default/secrets/master.key` |

Override with:

```sh
TASKCORE_HOME=/custom/home TASKCORE_INSTANCE_ID=dev pnpm khulnasoft run
```

Or pass `--data-dir` directly on any command:

```sh
npx khulnasoft run --data-dir ./tmp/taskcore-dev
npx khulnasoft doctor --data-dir ./tmp/taskcore-dev
```
