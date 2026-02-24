#!/usr/bin/env node
/**
 * Agent Status Tracker (friday CLI)
 * 
 * Tracks Friday's real-time work status for Mission Control integration.
 * Lightweight, zero-dependency, local-first.
 * 
 * Usage:
 *   friday status          # Show current status
 *   friday working "task"  # Set status to working with task description
 *   friday done            # Mark current task complete
 *   friday idle            # Set status to idle
 *   friday note "text"     # Add a progress note
 *   friday log             # Show recent activity log
 *   friday export          # Export status as markdown
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(process.env.HOME || '/tmp', '.friday-status');
const STATUS_FILE = path.join(DATA_DIR, 'status.json');
const LOG_FILE = path.join(DATA_DIR, 'activity.log');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize status file if it doesn't exist
if (!fs.existsSync(STATUS_FILE)) {
  fs.writeFileSync(STATUS_FILE, JSON.stringify({
    status: 'idle',
    task: null,
    details: null,
    startedAt: null,
    updatedAt: new Date().toISOString(),
    notes: []
  }, null, 2));
}

function readStatus() {
  return JSON.parse(fs.readFileSync(STATUS_FILE, 'utf8'));
}

function writeStatus(data) {
  data.updatedAt = new Date().toISOString();
  fs.writeFileSync(STATUS_FILE, JSON.stringify(data, null, 2));
  
  // Also write to Mission Control location if it exists
  const mcStatusPath = path.join(process.env.HOME || '/tmp', '.openclaw', 'workspace', 'agent-status.json');
  try {
    fs.writeFileSync(mcStatusPath, JSON.stringify(data, null, 2));
  } catch (e) {
    // Mission Control path might not exist, that's okay
  }
}

function logActivity(entry) {
  const timestamp = new Date().toISOString();
  const logLine = `[${timestamp}] ${entry}\n`;
  fs.appendFileSync(LOG_FILE, logLine);
}

function formatDuration(startTime) {
  if (!startTime) return 'N/A';
  const start = new Date(startTime);
  const now = new Date();
  const diff = Math.floor((now - start) / 1000);
  
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  return `${Math.floor(diff / 3600)}h ${Math.floor((diff % 3600) / 60)}m`;
}

function showStatus() {
  const data = readStatus();
  const timestamp = new Date(data.updatedAt).toLocaleTimeString();
  
  console.log('\n🪐  Friday Status');
  console.log('─'.repeat(40));
  console.log(`Status:   ${data.status === 'working' ? '🟡' : data.status === 'idle' ? '🟢' : '🔴'} ${data.status.toUpperCase()}`);
  
  if (data.task) {
    console.log(`Task:     ${data.task}`);
  }
  
  if (data.status === 'working' && data.startedAt) {
    console.log(`Duration: ${formatDuration(data.startedAt)}`);
  }
  
  if (data.details) {
    console.log(`Details:  ${data.details}`);
  }
  
  if (data.notes && data.notes.length > 0) {
    console.log(`\nRecent Notes:`);
    data.notes.slice(-3).forEach((note, i) => {
      const time = new Date(note.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      console.log(`  ${i + 1}. [${time}] ${note.text}`);
    });
  }
  
  console.log(`\nLast updated: ${timestamp}`);
  console.log('');
}

function setWorking(task) {
  const data = readStatus();
  data.status = 'working';
  data.task = task;
  data.startedAt = new Date().toISOString();
  data.notes = [];
  writeStatus(data);
  logActivity(`STARTED: ${task}`);
  console.log(`🟡 Now working: ${task}`);
}

function setDone() {
  const data = readStatus();
  if (!data.task) {
    console.log('⚠️  No active task to complete');
    return;
  }
  const duration = formatDuration(data.startedAt);
  logActivity(`COMPLETED: ${data.task} (${duration})`);
  console.log(`✅ Completed: ${data.task} (${duration})`);
  
  data.status = 'idle';
  data.task = null;
  data.details = null;
  data.startedAt = null;
  data.notes = [];
  writeStatus(data);
}

function setIdle() {
  const data = readStatus();
  if (data.status === 'working' && data.task) {
    logActivity(`PAUSED: ${data.task}`);
  }
  data.status = 'idle';
  data.task = null;
  data.details = null;
  data.startedAt = null;
  writeStatus(data);
  console.log('🟢 Status: IDLE');
}

function addNote(text) {
  const data = readStatus();
  if (!data.notes) data.notes = [];
  data.notes.push({ text, at: new Date().toISOString() });
  writeStatus(data);
  logActivity(`NOTE: ${text}`);
  console.log(`📝 Note added`);
}

function setDetails(text) {
  const data = readStatus();
  data.details = text;
  writeStatus(data);
  console.log(`📋 Details updated`);
}

function showLog(limit = 20) {
  if (!fs.existsSync(LOG_FILE)) {
    console.log('No activity log yet.');
    return;
  }
  
  const lines = fs.readFileSync(LOG_FILE, 'utf8')
    .split('\n')
    .filter(line => line.trim())
    .slice(-limit);
  
  console.log('\n📜 Recent Activity');
  console.log('─'.repeat(50));
  lines.forEach(line => console.log(line));
  console.log('');
}

function exportMarkdown() {
  const data = readStatus();
  const md = `# Friday Agent Status

**Status:** ${data.status.toUpperCase()}  
**Last Updated:** ${new Date(data.updatedAt).toLocaleString()}

${data.task ? `**Current Task:** ${data.task}  ` : ''}
${data.startedAt ? `**Started:** ${new Date(data.startedAt).toLocaleString()}  ` : ''}
${data.details ? `**Details:** ${data.details}  ` : ''}

${data.notes && data.notes.length > 0 ? `## Notes

${data.notes.map(n => `- **${new Date(n.at).toLocaleTimeString()}:** ${n.text}`).join('\n')}
` : ''}

---
*Generated by agent-status*
`;

  const exportPath = path.join(DATA_DIR, 'status-export.md');
  fs.writeFileSync(exportPath, md);
  console.log(`📄 Exported to: ${exportPath}`);
}

// CLI argument parsing
const args = process.argv.slice(2);
const command = args[0];

switch (command) {
  case 'status':
  case undefined:
    showStatus();
    break;
    
  case 'working':
  case 'work':
    if (!args[1]) {
      console.log('Usage: friday working "task description"');
      process.exit(1);
    }
    setWorking(args.slice(1).join(' '));
    break;
    
  case 'done':
  case 'complete':
    setDone();
    break;
    
  case 'idle':
    setIdle();
    break;
    
  case 'note':
    if (!args[1]) {
      console.log('Usage: friday note "your note here"');
      process.exit(1);
    }
    addNote(args.slice(1).join(' '));
    break;
    
  case 'details':
    if (!args[1]) {
      console.log('Usage: friday details "progress update"');
      process.exit(1);
    }
    setDetails(args.slice(1).join(' '));
    break;
    
  case 'log':
    showLog(parseInt(args[1]) || 20);
    break;
    
  case 'export':
    exportMarkdown();
    break;
    
  case '--test':
    console.log('✅ Agent Status CLI is working');
    break;
    
  default:
    console.log(`
🪐  Friday Agent Status Tracker

Usage:
  friday status           Show current status
  friday working "task"   Start working on a task
  friday done             Mark current task complete
  friday idle             Set status to idle
  friday note "text"      Add a progress note
  friday details "text"   Update task details/progress
  friday log [n]          Show last n activity entries
  friday export           Export status as markdown

Status file: ~/.friday-status/status.json
Mission Control: ~/.openclaw/workspace/agent-status.json
`);
}
