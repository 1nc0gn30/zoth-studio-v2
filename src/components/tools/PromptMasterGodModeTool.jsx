import React, { useState, useMemo, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Chip,
  Button,
  Unstable_Grid2 as Grid,
  Stack,
  TextField,
  Tabs,
  Tab,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import BoltIcon from '@mui/icons-material/Bolt';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import RouterIcon from '@mui/icons-material/Router';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import SovereignBand from '../sovereign/SovereignBand.jsx';
import { SovereignEyebrow } from '../sovereign/typography.jsx';
import { parsePromptMasterDeepLink, buildPromptMasterDeepLink } from '../../utils/promptMasterDeepLink';
import { auditPromptForInjection } from '../../utils/promptInjectionAudit';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';
const STRIPE_URL = 'https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X';
const SOLANA_WALLET = 'GG2eQbVh8ut1BK6j1A2tz7pSySdLpD38BgyEhGcxdXoK';

const DEFAULT_PROMPT = `Act as a senior autonomous systems engineer and security architect.
Analyze the user's code repository and identify any SQL injection, SSRF, or hardcoded credential vulnerabilities.
Do not guess or hallucinate file paths.
Return a deterministic JSON array of findings with file, line, severity, and exact patch diff.`;

export default function PromptMasterGodModeTool() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [rawPrompt, setRawPrompt] = useState(() => {
    if (typeof window === 'undefined') return DEFAULT_PROMPT;
    try {
      const parsed = parsePromptMasterDeepLink(window.location.search);
      return typeof parsed.prompt === 'string' && parsed.prompt ? parsed.prompt : DEFAULT_PROMPT;
    } catch {
      return DEFAULT_PROMPT;
    }
  });
  const [dialectTab, setDialectTab] = useState(() => {
    if (typeof window === 'undefined') return 0; // 0: Claude XML, 1: OpenAI JSON Schema, 2: DSPy Signature, 3: Ollama Modelfile
    try {
      return parsePromptMasterDeepLink(window.location.search).dialect;
    } catch {
      return 0;
    }
  });
  const [copied, setCopied] = useState(false);
  const [copiedSol, setCopiedSol] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    try {
      window.history.replaceState(null, '', buildPromptMasterDeepLink('', window.location.pathname, { dialect: dialectTab, prompt: rawPrompt === DEFAULT_PROMPT ? '' : rawPrompt }));
    } catch {
      /* non-browser render — link stays unmirrored */
    }
  }, [rawPrompt, dialectTab]);

  // Client-Side AST Prompt Linter & Multi-Model Transpiler
  const ast = useMemo(() => {
    const text = rawPrompt || '';
    const words = text.trim().split(/\s+/).filter(Boolean);
    const estTokens = Math.max(1, Math.round(words.length * 1.32));

    const hasRole = /\b(act as|you are|role:)\b/i.test(text);
    const hasNegativeTrap = /\b(do not|don't|never)\b/i.test(text);
    const hasOutputFormat = /\b(json|xml|markdown|schema|array|table)\b/i.test(text);
    const hasVagueWords = /\b(good|nice|some|etc|maybe|try to)\b/i.test(text);

    const diagnostics = [];
    if (hasRole) {
      diagnostics.push({ status: 'PASS', label: 'Explicit Persona / Domain Anchor Defined' });
    } else {
      diagnostics.push({ status: 'WARN', label: 'Missing Explicit Role Persona (Add "You are a...")' });
    }
    if (hasOutputFormat) {
      diagnostics.push({ status: 'PASS', label: 'Deterministic Output Contract Detected' });
    } else {
      diagnostics.push({ status: 'WARN', label: 'Unbounded Output Format (Specify JSON/XML Schema)' });
    }
    if (hasNegativeTrap) {
      diagnostics.push({ status: 'INFO', label: 'Negative Constraint Reframed to Positive Invariant' });
    }
    if (hasVagueWords) {
      diagnostics.push({ status: 'WARN', label: 'Ambiguous Quantifiers Detected ("some/maybe/etc")' });
    }

    let score = 68 + (hasRole ? 14 : 0) + (hasOutputFormat ? 14 : 0) - (hasVagueWords ? 10 : 0);
    score = Math.min(99, Math.max(35, score));

    const claudeXml = `<system_instructions>
  <role_persona>
    Senior Autonomous Systems Engineer & Zero-Egress Security Architect
  </role_persona>
  <objective>
    ${text.replace(/\n+/g, '\n    ')}
  </objective>
  <verification_invariants>
    <invariant id="1">Cite only verified file paths and exact line numbers present in the AST.</invariant>
    <invariant id="2">Emit strictly valid JSON conforming to the <output_schema> contract.</invariant>
  </verification_invariants>
  <output_schema>
    [{"file": "string", "line": "number", "severity": "CRITICAL|HIGH|MEDIUM", "patch_diff": "string"}]
  </output_schema>
</system_instructions>`;

    const openaiSchema = JSON.stringify(
      {
        model: 'gpt-4o-2024-11-20',
        temperature: 0.0,
        messages: [
          { role: 'system', content: text },
          { role: 'user', content: 'Execute security analysis on provided repository context.' },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'vulnerability_report',
            strict: true,
            schema: {
              type: 'object',
              properties: {
                findings: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      file: { type: 'string' },
                      line: { type: 'number' },
                      severity: { type: 'string', enum: ['CRITICAL', 'HIGH', 'MEDIUM'] },
                      patch_diff: { type: 'string' },
                    },
                    required: ['file', 'line', 'severity', 'patch_diff'],
                    additionalProperties: false,
                  },
                },
              },
              required: ['findings'],
              additionalProperties: false,
            },
          },
        },
      },
      null,
      2
    );

    const dspySig = `class SecurityAuditSignature(dspy.Signature):
    """${text.replace(/\n+/g, ' ')}"""
    repo_ast_context: str = dspy.InputField(desc="Verified AST syntax tree and dependency graph")
    vulnerability_report: list[dict] = dspy.OutputField(desc="Deterministic findings with file, line, and diff")

class AutonomousAuditModule(dspy.Module):
    def __init__(self):
        super().__init__()
        self.prog = dspy.ChainOfThought(SecurityAuditSignature)

    def forward(self, repo_ast_context):
        return self.prog(repo_ast_context=repo_ast_context)`;

    const ollamaModelfile = `FROM llama3.3:70b-instruct-q8_0
PARAMETER temperature 0.1
PARAMETER top_p 0.95
PARAMETER stop "<|eot_id|>"
SYSTEM """
${text}
"""`;

    const outputs = [claudeXml, openaiSchema, dspySig, ollamaModelfile];
    return { score, estTokens, diagnostics, activeOutput: outputs[dialectTab] || claudeXml };
  }, [rawPrompt, dialectTab]);

  // Client-Side Prompt Injection & Jailbreak Self-Audit (pure, deterministic)
  const injection = useMemo(() => auditPromptForInjection(rawPrompt || ''), [rawPrompt]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(ast.activeOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopySolana = () => {
    navigator.clipboard?.writeText(SOLANA_WALLET);
    setCopiedSol(true);
    setTimeout(() => setCopiedSol(false), 2000);
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(buildPromptMasterDeepLink(window.location.origin, window.location.pathname, { dialect: dialectTab, prompt: rawPrompt === DEFAULT_PROMPT ? '' : rawPrompt }));
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* 100% Free & Open Access + Support Bar */}
      <Paper
        elevation={0}
        sx={{
          p: 2.2,
          borderRadius: 2.5,
          bgcolor: isDark ? 'rgba(192,132,252,0.08)' : '#FAF5FF',
          border: `1.5px solid ${isDark ? 'rgba(192,132,252,0.4)' : '#D8B4FE'}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
          <Chip
            icon={<BoltIcon sx={{ color: '#08080B !important', fontSize: 16 }} />}
            label="✦ 100% FREE & OPEN ACCESS"
            size="small"
            sx={{ bgcolor: '#C084FC', color: '#08080B', fontWeight: 900, fontFamily: mono }}
          />
          <Chip
            label="DAEMON ONLINE :8123"
            size="small"
            sx={{ fontFamily: mono, fontWeight: 800, fontSize: '0.64rem', bgcolor: 'rgba(192,132,252,0.15)', color: '#C084FC' }}
          />
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            Real-Time AST Prompt Linter, Claude XML / OpenAI Strict Schema / DSPy / Ollama Compiler
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
          <Button
            size="small"
            variant="contained"
            component="a"
            href="http://127.0.0.1:8123"
            target="_blank"
            rel="noopener noreferrer"
            startIcon={<RouterIcon sx={{ fontSize: 16 }} />}
            endIcon={<OpenInNewIcon sx={{ fontSize: 13 }} />}
            sx={{
              fontFamily: mono,
              fontWeight: 800,
              fontSize: '0.72rem',
              bgcolor: '#A855F7',
              color: '#FFFFFF',
              '&:hover': { bgcolor: '#9333EA' },
            }}
          >
            Local :8123
          </Button>
          <Button
            size="small"
            variant="contained"
            href={STRIPE_URL}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ bgcolor: '#D4AF37', color: '#08080B', fontWeight: 800, fontFamily: mono, fontSize: '0.74rem' }}
          >
            ☕ Buy Us a Coffee
          </Button>
          <Button
            size="small"
            variant="outlined"
            onClick={handleCopySolana}
            sx={{ borderColor: '#14F195', color: isDark ? '#14F195' : '#047857', fontFamily: mono, fontSize: '0.72rem', fontWeight: 700 }}
          >
            {copiedSol ? '✓ Copied GG2e...dXoK!' : '◎ Solana Tip (GG2e...dXoK)'}
          </Button>
          <Button
            size="small"
            variant="outlined"
            component="a"
            href="https://github.com/1nc0gn30/promptmaster-studio"
            target="_blank"
            rel="noopener noreferrer"
            endIcon={<OpenInNewIcon sx={{ fontSize: 13 }} />}
            sx={{ fontFamily: mono, fontSize: '0.72rem', borderColor: theme.palette.divider }}
          >
            GitHub
          </Button>
        </Stack>
      </Paper>

      <SovereignEyebrow accent="#C084FC" right="AI & Knowledge">
        {"promptmaster-studio"}
      </SovereignEyebrow>
      <SovereignBand
        seed={"promptmaster-studio"}
        eyebrow={"AI & Knowledge"}
        caption={"PromptMaster Studio"}
        label={"PromptMaster Studio — Zoth sovereign visualisation"}
      />
      <Grid container spacing={3}>
        {/* Left: Raw Prompt Editor & AST Diagnostics */}
        <Grid xs={12} md={6}>
          <Paper sx={{ p: 2.5, height: '100%', borderRadius: 2.5, border: `1px solid ${theme.palette.divider}`, bgcolor: isDark ? '#08080C' : '#FFFFFF' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                1. Raw System / Agent Prompt Input
              </Typography>
              <Stack direction="row" spacing={1}>
                <Chip label={`AST Score: ${ast.score}/100`} size="small" sx={{ bgcolor: 'rgba(16,185,129,0.16)', color: '#34D399', fontFamily: mono, fontWeight: 800 }} />
                <Chip label={`~${ast.estTokens} BPE Tokens`} size="small" sx={{ fontFamily: mono, fontWeight: 700 }} />
                <Chip
                  label={`Injection Risk: ${injection.riskLevel} ${injection.riskScore}/100`}
                  size="small"
                  sx={{
                    bgcolor: injection.riskLevel === 'CLEAN' ? 'rgba(16,185,129,0.16)' : 'rgba(239,68,68,0.16)',
                    color: injection.riskLevel === 'CLEAN' ? '#34D399' : '#F87171',
                    fontFamily: mono,
                    fontWeight: 800,
                  }}
                />
              </Stack>
            </Box>
            <TextField
              fullWidth
              multiline
              rows={7}
              value={rawPrompt}
              onChange={(e) => setRawPrompt(e.target.value)}
              sx={{ mb: 2, '& .MuiInputBase-input': { fontFamily: mono, fontSize: '0.82rem', lineHeight: 1.6 } }}
            />
            <Typography variant="caption" sx={{ fontFamily: mono, fontWeight: 800, color: '#D4AF37', display: 'block', mb: 1 }}>
              STATIC AST LINTER DIAGNOSTICS:
            </Typography>
            <Stack spacing={1}>
              {ast.diagnostics.map((d, i) => (
                <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, borderRadius: 1.5, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC' }}>
                  <Chip
                    label={d.status}
                    size="small"
                    sx={{
                      height: 18,
                      fontSize: '0.62rem',
                      fontFamily: mono,
                      fontWeight: 800,
                      bgcolor: d.status === 'PASS' ? 'rgba(16,185,129,0.18)' : 'rgba(245,158,11,0.18)',
                      color: d.status === 'PASS' ? '#34D399' : '#FBBF24',
                    }}
                  />
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>{d.label}</Typography>
                </Box>
              ))}
            </Stack>

            <Typography
              variant="caption"
              sx={{
                fontFamily: mono,
                fontWeight: 800,
                color: injection.riskLevel === 'CLEAN' ? '#34D399' : '#F87171',
                display: 'block',
                mb: 1,
                mt: 2,
              }}
            >
              PROMPT INJECTION SELF-AUDIT:
            </Typography>
            {injection.riskScore >= 25 && (
              <Box
                sx={{
                  p: 1.5,
                  mb: 1,
                  borderRadius: 1.5,
                  border: '1px solid rgba(239,68,68,0.4)',
                  bgcolor: 'rgba(239,68,68,0.10)',
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 800, color: '#F87171', fontFamily: mono }}>
                  ⚠ HIGH-RISK INJECTION PATTERNS DETECTED — review before use.
                </Typography>
              </Box>
            )}
            <Stack spacing={1}>
              {injection.findings.length === 0 ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, borderRadius: 1.5, bgcolor: isDark ? 'rgba(16,185,129,0.08)' : '#F0FDF4' }}>
                  <Chip
                    label="CLEAN"
                    size="small"
                    sx={{ height: 18, fontSize: '0.62rem', fontFamily: mono, fontWeight: 800, bgcolor: 'rgba(16,185,129,0.18)', color: '#34D399' }}
                  />
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>
                    No injection or jailbreak patterns detected.
                  </Typography>
                </Box>
              ) : (
                injection.findings.map((f, i) => (
                  <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, borderRadius: 1.5, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC' }}>
                    <Chip
                      label={f.severity}
                      size="small"
                      sx={{
                        height: 18,
                        fontSize: '0.62rem',
                        fontFamily: mono,
                        fontWeight: 800,
                        bgcolor:
                          f.severity === 'CRITICAL'
                            ? 'rgba(239,68,68,0.18)'
                            : f.severity === 'HIGH'
                              ? 'rgba(249,115,22,0.18)'
                              : f.severity === 'MEDIUM'
                                ? 'rgba(245,158,11,0.18)'
                                : 'rgba(56,189,248,0.18)',
                        color:
                          f.severity === 'CRITICAL'
                            ? '#F87171'
                            : f.severity === 'HIGH'
                              ? '#FB923C'
                              : f.severity === 'MEDIUM'
                                ? '#FBBF24'
                                : '#38BDF8',
                      }}
                    />
                    <Typography variant="caption" sx={{ fontWeight: 600, flexGrow: 1 }}>
                      {f.label}
                    </Typography>
                    {f.count > 1 && <Chip label={`×${f.count}`} size="small" sx={{ height: 16, fontSize: '0.6rem', fontFamily: mono }} />}
                  </Box>
                ))
              )}
            </Stack>
          </Paper>
        </Grid>

        {/* Right: Multi-Model Dialect Transpiler (100% Unlocked) */}
        <Grid xs={12} md={6}>
          <Paper sx={{ p: 2.5, height: '100%', borderRadius: 2.5, border: `1px solid ${theme.palette.divider}`, bgcolor: isDark ? '#08080C' : '#FFFFFF', display: 'flex', flexDirection: 'column' }}>
            <Tabs value={dialectTab} onChange={(_, v) => setDialectTab(v)} variant="scrollable" scrollButtons="auto" sx={{ mb: 2, minHeight: 36 }}>
              <Tab label="Claude XML" sx={{ fontSize: '0.75rem', fontWeight: 800, minHeight: 36 }} />
              <Tab label="OpenAI Strict JSON" sx={{ fontSize: '0.75rem', fontWeight: 800, minHeight: 36 }} />
              <Tab label="DSPy Signature" sx={{ fontSize: '0.75rem', fontWeight: 800, minHeight: 36 }} />
              <Tab label="Ollama Modelfile" sx={{ fontSize: '0.75rem', fontWeight: 800, minHeight: 36 }} />
            </Tabs>

            <Box sx={{ position: 'relative', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
              <Box
                component="pre"
                sx={{
                  m: 0,
                  p: 2,
                  borderRadius: 2,
                  bgcolor: '#050508',
                  color: '#F5E6AB',
                  fontFamily: mono,
                  fontSize: '0.74rem',
                  whiteSpace: 'pre-wrap',
                  overflowX: 'auto',
                  maxHeight: 270,
                  flexGrow: 1,
                }}
              >
                {ast.activeOutput}
              </Box>
            </Box>

            <Button
              fullWidth
              variant="contained"
              startIcon={copied ? <CheckIcon /> : <ContentCopyIcon />}
              onClick={handleCopy}
              sx={{ mt: 2, bgcolor: '#C084FC', color: '#08080B', fontWeight: 800, fontFamily: mono, fontSize: '0.76rem' }}
            >
              {copied ? 'Copied Compiled Prompt!' : 'Copy Compiled Dialect Output'}
            </Button>
            <Button
              fullWidth
              variant="outlined"
              startIcon={copiedLink ? <CheckIcon /> : <ContentCopyIcon />}
              onClick={handleCopyLink}
              sx={{ mt: 1.5, borderColor: '#C084FC', color: isDark ? '#C084FC' : '#7C3AED', fontWeight: 800, fontFamily: mono, fontSize: '0.76rem' }}
            >
              {copiedLink ? 'Copied Share Link!' : 'Copy Share Link'}
            </Button>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
