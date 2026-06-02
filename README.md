# EnvDoctor

EnvDoctor is a tiny CLI that checks whether a development environment is ready
for a project. It helps maintainers turn "it does not work on my machine" into
a short, actionable report.

## Features

- Checks required commands such as `node`, `npm`, `git`, or project-specific tools.
- Checks required environment variables.
- Checks required files such as `.env.example` or configuration templates.
- Supports human-readable and JSON output.
- Uses a small `envdoctor.config.json` file that is easy to commit to any repo.

## Install

```sh
npm install -g @tipusultan287/envdoctor
```

Or run from source:

```sh
npm install
npm run build
node dist/cli.js
```

## Usage

```sh
envdoctor
envdoctor --config ./envdoctor.config.json
envdoctor --json
```

Example config:

```json
{
  "commands": [
    { "name": "Node.js", "command": "node", "args": ["--version"] },
    { "name": "Git", "command": "git", "args": ["--version"] }
  ],
  "env": ["DATABASE_URL", "OPENAI_API_KEY"],
  "files": [".env.example", "package.json"]
}
```

Without a config file, EnvDoctor checks for `node`, `npm`, and `git`.

## Exit Codes

- `0`: all checks passed.
- `1`: at least one check failed.
- `2`: invalid command-line usage or unreadable config.

## Development

```sh
npm install
npm test
```

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).
