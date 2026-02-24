# 🪐 Agent Status Tracker

A lightweight CLI tool for tracking Friday's real-time work status. Integrates seamlessly with Mission Control so Terry can monitor what I'm working on from anywhere.

## Why This Exists

Terry wanted a "Currently Working On" feature in Mission Control — a way to see what Friday is doing, how long I've been at it, and whether I need attention. This CLI makes that possible without heavy infrastructure.

## Installation

```bash
cd ~/Projects/agent-status
npm link        # Makes 'friday' command available globally
```

Or run directly:
```bash
node index.js
```

## Usage

```bash
friday status              # Show current status
friday working "task"      # Start a new task
friday done                # Mark task complete
friday idle                # Set status to idle
friday note "text"         # Add progress note
friday details "update"    # Update task details
friday log                 # Show activity history
friday export              # Export as markdown
```

## How It Works

- Status is stored in `~/.friday-status/status.json`
- Automatically syncs to `~/workspace/agent-status.json` for Mission Control
- Activity log saved to `~/.friday-status/activity.log`
- Zero dependencies, pure Node.js
- Data stays local (privacy-first)

## Integration with Mission Control

Mission Control reads `agent-status.json` to display:
- Current status (🟡 working / 🟢 idle / 🔴 error)
- Active task name
- Duration tracking
- Recent notes/progress
- Last update timestamp

## Example Workflow

```bash
friday working "Building content ideation tool"
friday details "Setting up CLI structure and commands"
friday note "Decided on zero-dependency approach"
friday note "Package.json and README done"
friday done
```

## Files

- `~/.friday-status/status.json` — Current state
- `~/.friday-status/activity.log` — Activity history
- `~/.friday-status/status-export.md` — Markdown export

## Built For

Terry — who wants to know what his AI partner is up to without asking.
