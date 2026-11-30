import DeleteOutline from '@mui/icons-material/DeleteOutline';
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { startCase } from 'lodash';
import { useState } from 'react';
import { SelectComponent, TabPanel } from '@/components/common';
import { useVariableContext } from '@/contexts/VariableContext';

export interface CouplingInfo {
  couplingType: 'XMPP' | 'WebSocket';
  couplingPassword: string;
  user: string;
  couplingURL: string | null;
  timeout: number;
  logCouplingMsgs: boolean;
}

export interface RunConfig {
  opsVer: number;
  runct: number;
  jsonRes: string;
  variables: string[];
  initVars: {
    varName: string;
    value: string;
  }[];
  runtime: string;
  seed: number | null;
  debug: 'basic' | 'detailed' | 'off';
  debugStartIdx: number | null;
  debugEndIdx: number | null;
  pathResultsInterval: number;
  threads: number | null;
  clearThreadTemps: boolean;
  couplingInfo?: CouplingInfo;
}

export const defaultRunConfig: RunConfig = {
  opsVer: 1.02,
  runct: 100,
  jsonRes: '',
  variables: [],
  initVars: [],
  runtime: '365.00:00:00',
  seed: 0,
  debug: 'off',
  debugStartIdx: null,
  debugEndIdx: null,
  pathResultsInterval: 1000,
  threads: null,
  clearThreadTemps: true,
};

const defaultCouplingInfo: CouplingInfo = {
  couplingType: 'XMPP',
  couplingPassword: 'secret',
  user: 'user',
  couplingURL: null,
  timeout: 30,
  logCouplingMsgs: true,
};

interface TimeSpanParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

// Parses a .NET TimeSpan string ("d.hh:mm:ss" or "hh:mm:ss").
function parseTimeSpan(value: string): TimeSpanParts {
  const match = /^(?:(\d+)\.)?(\d+):(\d+):(\d+)/.exec(value);
  if (!match) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  return {
    days: Number(match[1] ?? 0),
    hours: Number(match[2]),
    minutes: Number(match[3]),
    seconds: Number(match[4]),
  };
}

function formatTimeSpan({ days, hours, minutes, seconds }: TimeSpanParts) {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${days.toString()}.${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

// Empty input maps to null so optional numeric options can be cleared.
function toOptionalInt(value: string) {
  return value === '' ? null : Math.trunc(Number(value));
}

// Empty input maps to NaN so required numeric options fail validation instead of becoming 0.
function toRequiredInt(value: string) {
  return value === '' ? Number.NaN : Math.trunc(Number(value));
}

function numberValue(value: number | null) {
  return value === null || Number.isNaN(value) ? '' : value;
}

const isPositiveInt = (value: number) => Number.isInteger(value) && value > 0;

const fieldProps = { size: 'small', fullWidth: true } as const;

interface RunConfigDialogProps {
  open: boolean;
  config: RunConfig;
  onSave: (config: RunConfig) => void;
  onSaveAndRun: (config: RunConfig) => void;
  onClose: () => void;
}

export const RunConfigDialog: React.FC<RunConfigDialogProps> = ({
  open: isOpen,
  config,
  onSave,
  onSaveAndRun,
  onClose,
}) => {
  const { variableList } = useVariableContext();
  const [draft, setDraft] = useState<RunConfig>(config);
  const [tab, setTab] = useState(0);

  const update = (changes: Partial<RunConfig>) => {
    setDraft(prev => ({ ...prev, ...changes }));
  };

  const updateCoupling = (changes: Partial<CouplingInfo>) => {
    setDraft(prev => ({
      ...prev,
      couplingInfo: {
        ...(prev.couplingInfo ?? defaultCouplingInfo),
        ...changes,
      },
    }));
  };

  const runtime = parseTimeSpan(draft.runtime);
  const updateRuntime = (part: keyof TimeSpanParts, value: string) => {
    const n = Math.max(0, Math.trunc(Number(value) || 0));
    update({ runtime: formatTimeSpan({ ...runtime, [part]: n }) });
  };

  const variableNames = variableList.value.map(v => v.name);
  const coupling = draft.couplingInfo;

  const errors = {
    runct: !isPositiveInt(draft.runct),
    pathResultsInterval:
      !Number.isInteger(draft.pathResultsInterval)
      || (draft.pathResultsInterval < 1 && draft.pathResultsInterval !== -1),
    threads: draft.threads !== null && draft.threads < 1,
    debugRange:
      draft.debugStartIdx !== null
      && draft.debugEndIdx !== null
      && draft.debugEndIdx < draft.debugStartIdx,
    timeout: coupling ? !isPositiveInt(coupling.timeout) : false,
    couplingURL:
      coupling?.couplingType === 'WebSocket' && !coupling.couplingURL,
    initVars: draft.initVars.some(v => v.varName === '' && v.value !== ''),
  };
  const hasErrors = Object.values(errors).some(Boolean);

  // Tabs with an invalid field are marked so errors on hidden tabs aren't missed.
  const tabErrors = [
    errors.runct || errors.threads,
    errors.pathResultsInterval,
    errors.initVars,
    errors.debugRange,
    errors.timeout || errors.couplingURL,
  ];
  const tabLabels = ['General', 'Variables', 'Debug', 'Coupling'];

  return (
    <Dialog open={isOpen} onClose={onClose}>
      <DialogTitle>Run Options</DialogTitle>
      <DialogContent>
        <Box sx={{ width: { sm: 520 }, maxWidth: '100%' }}>
          <Tabs
            value={tab}
            onChange={(_, value: number) => {
              setTab(value);
            }}
            variant="scrollable"
            scrollButtons="auto"
            sx={{ borderBottom: 1, borderColor: 'divider' }}
          >
            {tabLabels.map((label, index) => (
              <Tab
                key={label}
                id={`simple-tab-${index.toString()}`}
                aria-controls={`simple-tabpanel-${index.toString()}`}
                label={tabErrors[index] ? `${label} •` : label}
                sx={tabErrors[index] ? { color: 'error.main' } : undefined}
              />
            ))}
          </Tabs>

          <Box sx={{ minHeight: 380 }}>
            <TabPanel value={tab} index={0}>
              <Stack spacing={2.5}>
                <TextField
                  {...fieldProps}
                  label="Number of runs"
                  type="number"
                  value={numberValue(draft.runct)}
                  onChange={e => {
                    update({ runct: toRequiredInt(e.target.value) });
                  }}
                  error={errors.runct}
                  helperText={
                    errors.runct
                      ? 'Enter a whole number of at least 1'
                      : undefined
                  }
                  slotProps={{ htmlInput: { min: 1 } }}
                />
                <Box>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 1 }}
                  >
                    Maximum simulation time per run
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    {(['days', 'hours', 'minutes', 'seconds'] as const).map(
                      part => (
                        <TextField
                          key={part}
                          size="small"
                          type="number"
                          label={startCase(part)}
                          value={runtime[part]}
                          onChange={e => {
                            updateRuntime(part, e.target.value);
                          }}
                          slotProps={{
                            htmlInput: {
                              min: 0,
                              max:
                                part === 'days'
                                  ? undefined
                                  : part === 'hours'
                                    ? 23
                                    : 59,
                            },
                          }}
                          sx={{ flex: part === 'days' ? 1.4 : 1 }}
                        />
                      ),
                    )}
                  </Stack>
                </Box>
                <TextField
                  {...fieldProps}
                  label="Random seed"
                  type="number"
                  value={numberValue(draft.seed)}
                  onChange={e => {
                    update({ seed: toOptionalInt(e.target.value) });
                  }}
                  helperText="Use the same seed to reproduce results. Leave blank for a different seed each time."
                />
                <Stack direction="row" spacing={2} alignItems="flex-start">
                  <TextField
                    {...fieldProps}
                    label="Threads"
                    type="number"
                    value={numberValue(draft.threads)}
                    onChange={e => {
                      update({ threads: toOptionalInt(e.target.value) });
                    }}
                    error={errors.threads}
                    helperText={
                      errors.threads
                        ? 'Enter at least 1, or leave blank'
                        : 'Leave blank to run single-threaded. Any value uses per-thread temp folders.'
                    }
                    slotProps={{ htmlInput: { min: 1 } }}
                    sx={{ flex: 1 }}
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={draft.clearThreadTemps}
                        onChange={e => {
                          update({ clearThreadTemps: e.target.checked });
                        }}
                      />
                    }
                    label="Delete thread temp files"
                    disabled={draft.threads === null}
                    sx={{ flex: 1, mt: 0.5 }}
                  />
                </Stack>
                <Stack>
                  <TextField
                    {...fieldProps}
                    label="Write every N runs"
                    type="number"
                    value={numberValue(draft.pathResultsInterval)}
                    onChange={e => {
                      update({
                        pathResultsInterval: toRequiredInt(e.target.value),
                      });
                    }}
                    error={errors.pathResultsInterval}
                    helperText={
                      errors.pathResultsInterval
                        ? 'Enter at least 1, or -1'
                        : '-1 writes once at the end.'
                    }
                    disabled={draft.jsonRes === ''}
                    sx={{ flex: 1 }}
                  />
                </Stack>
              </Stack>
            </TabPanel>

            <TabPanel value={tab} index={1}>
              <Stack spacing={3}>
                <Autocomplete
                  multiple
                  freeSolo
                  options={variableNames.filter(
                    n => !draft.variables.includes(n),
                  )}
                  value={draft.variables}
                  onChange={(_, value) => {
                    update({ variables: value });
                  }}
                  renderValue={(value, getItemProps) =>
                    value.map((option, index) => {
                      const { key, ...itemProps } = getItemProps({ index });
                      return (
                        <Chip
                          key={key}
                          size="small"
                          label={option}
                          {...itemProps}
                        />
                      );
                    })
                  }
                  renderInput={params => (
                    <TextField
                      {...params}
                      size="small"
                      label="Output variables"
                      helperText="Values to include in the results."
                    />
                  )}
                />

                <Box>
                  <Typography variant="subtitle2">Initial values</Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 1.5 }}
                  >
                    Overrides a variable's starting value. Variables that reset
                    each run get this value every run.
                  </Typography>
                  <Stack spacing={1.5}>
                    {draft.initVars.map((initVar, index) => (
                      <Stack
                        key={index}
                        direction="row"
                        spacing={1}
                        alignItems="flex-start"
                      >
                        <Autocomplete
                          freeSolo
                          options={variableNames}
                          value={initVar.varName}
                          onInputChange={(_, value) => {
                            update({
                              initVars: draft.initVars.map((v, i) =>
                                i === index ? { ...v, varName: value } : v,
                              ),
                            });
                          }}
                          renderInput={params => (
                            <TextField
                              {...params}
                              size="small"
                              label="Variable"
                              error={
                                initVar.varName === '' && initVar.value !== ''
                              }
                              helperText={
                                initVar.varName === '' && initVar.value !== ''
                                  ? 'Choose a variable'
                                  : undefined
                              }
                            />
                          )}
                          sx={{ flex: 3 }}
                        />
                        <TextField
                          size="small"
                          label="Value"
                          value={initVar.value}
                          onChange={e => {
                            update({
                              initVars: draft.initVars.map((v, i) =>
                                i === index
                                  ? { ...v, value: e.target.value }
                                  : v,
                              ),
                            });
                          }}
                          sx={{ flex: 2 }}
                        />
                        <IconButton
                          aria-label={`Remove initial value ${initVar.varName}`}
                          onClick={() => {
                            update({
                              initVars: draft.initVars.filter(
                                (_, i) => i !== index,
                              ),
                            });
                          }}
                        >
                          <DeleteOutline fontSize="small" />
                        </IconButton>
                      </Stack>
                    ))}
                  </Stack>
                  <Button
                    size="small"
                    onClick={() => {
                      update({
                        initVars: [
                          ...draft.initVars,
                          { varName: '', value: '' },
                        ],
                      });
                    }}
                    sx={{ mt: 1 }}
                  >
                    Add initial value
                  </Button>
                </Box>
              </Stack>
            </TabPanel>

            <TabPanel value={tab} index={2}>
              <Stack spacing={2.5}>
                <SelectComponent
                  label="Debug level"
                  value={draft.debug}
                  setValue={debug => {
                    update({ debug });
                  }}
                  fullWidth
                  sx={{ mt: 0 }}
                >
                  <MenuItem value="off">Off</MenuItem>
                  <MenuItem value="basic">Basic</MenuItem>
                  <MenuItem value="detailed">Detailed</MenuItem>
                </SelectComponent>
                <Stack direction="row" spacing={2} alignItems="flex-start">
                  <TextField
                    {...fieldProps}
                    label="First run to log"
                    type="number"
                    value={numberValue(draft.debugStartIdx)}
                    onChange={e => {
                      update({ debugStartIdx: toOptionalInt(e.target.value) });
                    }}
                    helperText="Blank logs from the first run."
                    disabled={draft.debug === 'off'}
                    slotProps={{ htmlInput: { min: 0 } }}
                  />
                  <TextField
                    {...fieldProps}
                    label="Last run to log"
                    type="number"
                    value={numberValue(draft.debugEndIdx)}
                    onChange={e => {
                      update({ debugEndIdx: toOptionalInt(e.target.value) });
                    }}
                    error={errors.debugRange}
                    helperText={
                      errors.debugRange
                        ? 'Must be after the first run'
                        : 'Blank logs through the last run.'
                    }
                    disabled={draft.debug === 'off'}
                    slotProps={{ htmlInput: { min: 0 } }}
                  />
                </Stack>
              </Stack>
            </TabPanel>

            <TabPanel value={tab} index={3}>
              <Stack spacing={2.5}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={coupling !== undefined}
                      onChange={e => {
                        update({
                          couplingInfo: e.target.checked
                            ? defaultCouplingInfo
                            : undefined,
                        });
                      }}
                    />
                  }
                  label="Couple with an external application"
                />
                {coupling ? (
                  <>
                    <SelectComponent
                      label="Connection type"
                      value={coupling.couplingType}
                      setValue={couplingType => {
                        updateCoupling({ couplingType });
                      }}
                      fullWidth
                      sx={{ mt: 0 }}
                    >
                      <MenuItem value="XMPP">XMPP</MenuItem>
                      <MenuItem value="WebSocket">WebSocket</MenuItem>
                    </SelectComponent>
                    {coupling.couplingType === 'WebSocket' && (
                      <TextField
                        {...fieldProps}
                        label="WebSocket URL"
                        value={coupling.couplingURL ?? ''}
                        onChange={e => {
                          updateCoupling({
                            couplingURL: e.target.value || null,
                          });
                        }}
                        placeholder="ws://localhost:8080"
                        error={errors.couplingURL}
                        helperText={
                          errors.couplingURL
                            ? 'A URL is required for WebSocket coupling'
                            : undefined
                        }
                      />
                    )}
                    <Stack direction="row" spacing={2}>
                      <TextField
                        {...fieldProps}
                        label="User"
                        value={coupling.user}
                        onChange={e => {
                          updateCoupling({ user: e.target.value });
                        }}
                      />
                      <TextField
                        {...fieldProps}
                        label="Password"
                        type="password"
                        value={coupling.couplingPassword}
                        onChange={e => {
                          updateCoupling({ couplingPassword: e.target.value });
                        }}
                      />
                    </Stack>
                    <Stack direction="row" spacing={2} alignItems="flex-start">
                      <TextField
                        {...fieldProps}
                        label="Timeout (seconds)"
                        type="number"
                        value={numberValue(coupling.timeout)}
                        onChange={e => {
                          updateCoupling({
                            timeout: toRequiredInt(e.target.value),
                          });
                        }}
                        error={errors.timeout}
                        helperText={
                          errors.timeout ? 'Enter at least 1' : undefined
                        }
                        slotProps={{ htmlInput: { min: 1 } }}
                        sx={{ flex: 1 }}
                      />
                      <FormControlLabel
                        control={
                          <Switch
                            checked={coupling.logCouplingMsgs}
                            onChange={e => {
                              updateCoupling({
                                logCouplingMsgs: e.target.checked,
                              });
                            }}
                          />
                        }
                        label="Log messages (debug builds)"
                        sx={{ flex: 1, mt: 0.5 }}
                      />
                    </Stack>
                  </>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    The simulation runs on its own. Turn on coupling to exchange
                    messages with a physics code or other simulator over XMPP or
                    WebSocket.
                  </Typography>
                )}
              </Stack>
            </TabPanel>
          </Box>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 3 }}>
        <Button
          aria-label="Save"
          onClick={() => {
            onSave({
              ...draft,
              initVars: draft.initVars.filter(v => v.varName !== ''),
            });
          }}
          variant="contained"
          disabled={hasErrors}
        >
          Save & Run
        </Button>
        <Button
          aria-label="Save & Run"
          onClick={() => {
            onSaveAndRun({
              ...draft,
              initVars: draft.initVars.filter(v => v.varName !== ''),
            });
          }}
          variant="contained"
          disabled={hasErrors}
        >
          Save
        </Button>
        <Button
          aria-label="Cancel"
          onClick={onClose}
          variant="contained"
          color="secondary"
        >
          Cancel
        </Button>
      </DialogActions>
    </Dialog>
  );
};
