import type {
  Action,
  EventDistributionParameter,
  EventDistributionParameterName,
  TimeVariableUnit,
} from '@/types/EMRALD_Model';
import {
  Alert,
  Box,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableContainer,
  TextField,
} from '@mui/material';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { SelectComponent } from '@/components/common';
import {
  StyledTableCell,
  StyledTableRow,
} from '@/components/forms/ActionForm/ActionToStateTable';
import { appData } from '@/hooks/useAppData';

type DistributionType = Required<Action>['distType'];

const distConfig: Record<DistributionType, string[]> = {
  dtNormal: ['Mean', 'Standard Deviation', 'Minimum', 'Maximum'],
  dtExponential: ['Rate', 'Minimum', 'Maximum'],
  dtWeibull: ['Shape', 'Scale', 'Minimum', 'Maximum'],
  dtLogNormal: ['Mean', 'Standard Deviation', 'Minimum', 'Maximum'],
  dtUniform: ['Minimum', 'Maximum'],
  dtTriangular: ['Peak', 'Minimum', 'Maximum'],
  dtGamma: ['Shape', 'Rate', 'Minimum', 'Maximum'],
  dtGompertz: ['Shape', 'Scale', 'Minimum', 'Maximum'],
  dtBeta: ['Minimum', 'Maximum'],
};

function getSuffix(
  distType: DistributionType | undefined,
  row: string,
): string | undefined {
  const suffixes: { [k in DistributionType]?: Record<string, string> } = {
    dtExponential: { Rate: '(Lambda)' },
    dtWeibull: { Shape: '(k)', Scale: '(Lambda)' },
    dtGamma: { Shape: '(Alpha)', Rate: '(inverse scale)' },
    dtGompertz: { Shape: '(eta)', Scale: '(beta)' },
  };
  return distType ? suffixes[distType]?.[row] : undefined;
}

type RowType = Record<string, EventDistributionParameter | undefined>;

const numberPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/;

// Keys added to invalidValues for cross-field rules; not parameter names.
const rangeErrorKey = 'MinimumMaximumRange';
const minNegativeErrorKey = 'MinimumNegative';

interface DistributionFieldsProps {
  distType: DistributionType | undefined;
  setDistType: (value: DistributionType) => void;
  parameters: EventDistributionParameter[] | undefined;
  setParameters: (value: EventDistributionParameter[]) => void;
  /**
   * Default time rate selector value. Required only when showTimeRate is true (i.e. the consumer
   * is the Event distribution form). For action-side use (atCngVarVal) the variable value is a
   * raw number, so time rates do not apply and these props can be omitted.
   */
  dfltTimeRate?: TimeVariableUnit | undefined;
  setDfltTimeRate?: (value: TimeVariableUnit) => void;
  invalidValues: Set<string>;
  setInvalidValues: React.Dispatch<React.SetStateAction<Set<string>>>;
  showVariableColumn?: boolean;
  /**
   * When false, hides the default-rate selector and the per-parameter time-rate column. Used by
   * the Change Var Value (atCngVarVal) form, where distribution samples are unitless raw values.
   */
  showTimeRate?: boolean;
  onVariableChecked?: (anyChecked: boolean) => void;
}

export const DistributionFields: React.FC<DistributionFieldsProps> = ({
  distType,
  setDistType,
  parameters,
  setParameters,
  dfltTimeRate,
  setDfltTimeRate,
  invalidValues,
  setInvalidValues,
  showVariableColumn = true,
  showTimeRate = true,
  onVariableChecked,
}) => {
  const [allRows, setAllRows] = useState<RowType>({});

  useEffect(() => {
    const rows: RowType = {};
    for (const param of parameters ?? []) {
      if (param.name) {
        const p: EventDistributionParameter = {
          value: param.value,
          useVariable: param.useVariable,
        };
        if (param.timeRate !== undefined) {
          p.timeRate = param.timeRate;
        }
        if (param.variable !== undefined) {
          p.variable = param.variable;
        }
        rows[param.name] = p;
      }
    }
    setAllRows(rows);
  }, []);

  useEffect(() => {
    setAllRows(prevAllRows => {
      const updatedAllRows = { ...prevAllRows };
      for (const param of parameters ?? []) {
        if (param.name !== undefined) {
          updatedAllRows[param.name] = {
            ...prevAllRows[param.name],
            value: param.value,
            timeRate: param.timeRate,
            useVariable: param.useVariable,
            variable: param.variable,
          };
        }
      }
      return updatedAllRows;
    });
  }, [parameters]);

  const variableChecked = useMemo(
    () => Object.values(allRows).some(row => row?.useVariable),
    [allRows],
  );

  useEffect(() => {
    onVariableChecked?.(variableChecked);
  }, [variableChecked, onVariableChecked]);

  const rowsToDisplay = distConfig[distType ?? 'dtNormal'];

  // Number of table columns, so a full-width info row can span all of them
  const infoColSpan = 2 + (showTimeRate ? 1 : 0) + (showVariableColumn ? 1 : 0);

  // Minimum must not exceed Maximum. Only checked when both are literal numbers (not variables).
  const getLiteralNumber = (row: string): number | undefined => {
    const r = allRows[row];
    if (!r || r.useVariable || !numberPattern.test(String(r.value))) {
      return undefined;
    }
    return Number(r.value);
  };
  const minValue = getLiteralNumber('Minimum');
  const maxValue = getLiteralNumber('Maximum');
  const rangeInvalid
    = minValue !== undefined && maxValue !== undefined && minValue > maxValue;
  const minNegative = minValue !== undefined && minValue < 0;

  // Track the range errors in invalidValues so they block saving like other invalid values.
  // invalidValues is also in the deps because handleDistTypeChange replaces the whole set.
  useEffect(() => {
    const checks: [string, boolean][] = [
      [rangeErrorKey, rangeInvalid],
      [minNegativeErrorKey, minNegative],
    ];
    if (checks.some(([key, invalid]) => invalidValues.has(key) !== invalid)) {
      setInvalidValues(prev => {
        const next = new Set(prev);
        for (const [key, invalid] of checks) {
          if (invalid) {
            next.add(key);
          } else {
            next.delete(key);
          }
        }
        return next;
      });
    }
  }, [rangeInvalid, minNegative, invalidValues, setInvalidValues]);

  // Informative messages for invalid input fields, indexed to match rowsToDisplay.
  // invalidValues is still what prevents saving; this only describes why a row is invalid.
  // The message is based on the current text rather than invalidValues alone, because a value
  // typed into the field stays a string (and in invalidValues) until handleBlur converts it.
  const errors = rowsToDisplay.map(row => {
    const value = allRows[row]?.value;
    if (invalidValues.has(row) && !numberPattern.test(String(value ?? ''))) {
      if (value === undefined || String(value).trim() === '') {
        return `${row} is required`;
      }
      return `${row} must be a number`;
    }
    if (minNegative && row === 'Minimum') {
      return 'Minimum must be greater than or equal to 0';
    }
    if (rangeInvalid && row === 'Minimum') {
      return 'Minimum must be less than or equal to Maximum';
    }
    if (rangeInvalid && row === 'Maximum') {
      return 'Maximum must be greater than or equal to Minimum';
    }
    return undefined;
  });

  const handleDistTypeChange = (newDistType: DistributionType) => {
    setDistType(newDistType);
    setInvalidValues(() => {
      const newInvalidValues = new Set<string>();
      for (const row of distConfig[newDistType]) {
        if (typeof allRows[row]?.value !== 'number') {
          newInvalidValues.add(row);
        }
      }
      return newInvalidValues;
    });
  };

  const handleSetParameters = (
    row: string,
    value: string | number | boolean | undefined,
    varName: 'value' | 'timeRate' | 'useVariable' | 'variable',
  ) => {
    const newParameters = parameters ? [...parameters] : [];
    let index = newParameters.findIndex(param => param.name === row);
    if (index === -1) {
      newParameters.push({
        name: row as EventDistributionParameterName,
        value: '',
        useVariable: false,
      });
      index = newParameters.length - 1;
    }

    // Omit optional properties rather than storing them as undefined
    const newValue
      = varName === 'timeRate' && value === 'default' ? undefined : value;
    const { [varName]: _, ...rest } = newParameters[index];
    newParameters[index] = (
      newValue === undefined ? rest : { ...rest, [varName]: newValue }
    ) as EventDistributionParameter;
    setParameters(newParameters);
  };

  const updateRow = (
    row: string,
    value: string | number | boolean | undefined,
    varName: 'value' | 'timeRate' | 'useVariable' | 'variable',
  ) => {
    setAllRows(prevAllRows => ({
      ...prevAllRows,
      [row]: {
        ...prevAllRows[row],
        value:
          varName === 'value'
            ? (value as string | number)
            : (prevAllRows[row]?.value ?? ''),
        timeRate:
          varName === 'timeRate'
            ? value === 'default'
              ? undefined
              : (value as TimeVariableUnit)
            : (prevAllRows[row]?.timeRate ?? undefined),
        useVariable:
          varName === 'useVariable'
            ? (value as boolean)
            : (prevAllRows[row]?.useVariable ?? false),
        variable:
          varName === 'variable'
            ? (value as string)
            : (prevAllRows[row]?.variable ?? undefined),
      },
    }));
  };

  const handleChange = (row: string, value: string) => {
    handleSetParameters(row, value, 'value');
    updateRow(row, value, 'value');
  };

  const handleBlur = (row: string, value: string) => {
    if (numberPattern.test(value)) {
      setInvalidValues(prev => {
        const next = new Set(prev);
        next.delete(row);
        return next;
      });
      let numericValue: string | number;
      if (/[Ee]/.test(value)) {
        numericValue = Number.parseFloat(value);
        if (Math.abs(Number(value.split(/[Ee]/)[1])) >= 4) {
          numericValue = value;
        }
      } else {
        numericValue = Number.parseFloat(value);
      }
      handleSetParameters(row, numericValue, 'value');
      updateRow(row, numericValue, 'value');
    } else {
      setInvalidValues(prev => new Set(prev).add(row));
    }
  };

  const handleRateChange = (row: string, value?: TimeVariableUnit) => {
    handleSetParameters(row, value, 'timeRate');
    updateRow(row, value, 'timeRate');
  };

  const handleUseVariableChange = (checked: boolean, row: string) => {
    handleSetParameters(row, checked, 'useVariable');
    updateRow(row, checked, 'useVariable');
  };

  const setParameterVariable = (value: string, row: string) => {
    handleSetParameters(row, value, 'variable');
    updateRow(row, value, 'variable');
    setInvalidValues(prev => {
      const next = new Set(prev);
      next.delete(row);
      return next;
    });
  };

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', my: 2 }}>
        <SelectComponent
          value={distType ?? 'dtNormal'}
          setValue={handleDistTypeChange}
          label="Distribution Type"
          sx={{ mt: 0 }}
        >
          <MenuItem value="dtNormal">Normal Distribution</MenuItem>
          <MenuItem value="dtExponential">Exp. Distribution</MenuItem>
          <MenuItem value="dtWeibull">Weibull Distribution</MenuItem>
          <MenuItem value="dtLogNormal">LogNorm Distribution</MenuItem>
          <MenuItem value="dtUniform">Uniform Distribution</MenuItem>
          <MenuItem value="dtTriangular">Triangular Distribution</MenuItem>
          <MenuItem value="dtGamma">Gamma Distribution</MenuItem>
          <MenuItem value="dtGompertz">Gompertz Distribution</MenuItem>
        </SelectComponent>
        {showTimeRate && setDfltTimeRate && (
          <SelectComponent
            value={dfltTimeRate ?? 'trHours'}
            setValue={setDfltTimeRate}
            label="Default Rate"
            sx={{ mt: 0, ml: 3 }}
          >
            <MenuItem value="trSeconds">Second</MenuItem>
            <MenuItem value="trMinutes">Minute</MenuItem>
            <MenuItem value="trHours">Hour</MenuItem>
            <MenuItem value="trDays">Day</MenuItem>
            <MenuItem value="trYears">Year</MenuItem>
          </SelectComponent>
        )}
      </Box>
      <TableContainer component={Paper}>
        <Table>
          <TableBody>
            {rowsToDisplay.map((row, i) => (
              <Fragment key={row}>
                <StyledTableRow>
                  <StyledTableCell>
                    {row} {getSuffix(distType, row)}
                  </StyledTableCell>
                  <StyledTableCell>
                    {allRows[row]?.useVariable ? (
                      <SelectComponent
                        label="Variable"
                        value={allRows[row].variable ?? ''}
                        setValue={value => {
                          setParameterVariable(value, row);
                        }}
                      >
                        {appData.value.VariableList.filter(
                          variable =>
                            variable.type === 'int'
                            || variable.type === 'double',
                        ).map((variable, idx) => (
                          <MenuItem key={idx} value={variable.name}>
                            {variable.name}
                          </MenuItem>
                        ))}
                      </SelectComponent>
                    ) : (
                      <TextField
                        value={allRows[row]?.value ?? ''}
                        onChange={e => {
                          handleChange(row, e.target.value);
                        }}
                        onBlur={e => {
                          handleBlur(row, e.target.value);
                        }}
                        size="small"
                        label={row}
                        type="text"
                        error={errors[i] !== undefined}
                        helperText={errors[i]}
                      />
                    )}
                  </StyledTableCell>
                  {showTimeRate && (
                    <StyledTableCell>
                      {!row.includes('Shape') && (
                        <SelectComponent
                          label="Time Rate"
                          value={
                            allRows[row]?.timeRate
                            ?? ('default' as TimeVariableUnit)
                          }
                          setValue={value => {
                            handleRateChange(row, value);
                          }}
                          sx={{ mt: 0 }}
                        >
                          <MenuItem value="default">Default</MenuItem>
                          <MenuItem value="trSeconds">Second</MenuItem>
                          <MenuItem value="trMinutes">Minute</MenuItem>
                          <MenuItem value="trHours">Hour</MenuItem>
                          <MenuItem value="trDays">Day</MenuItem>
                          <MenuItem value="trYears">Year</MenuItem>
                        </SelectComponent>
                      )}
                    </StyledTableCell>
                  )}
                  {showVariableColumn && (
                    <StyledTableCell>
                      <FormControlLabel
                        label="Use Variable"
                        value={allRows[row]?.useVariable ?? false}
                        control={
                          <Checkbox
                            checked={allRows[row]?.useVariable ?? false}
                            onChange={e => {
                              handleUseVariableChange(e.target.checked, row);
                            }}
                          />
                        }
                      />
                    </StyledTableCell>
                  )}
                </StyledTableRow>
                {row === 'Minimum' && allRows[row]?.useVariable && (
                  <StyledTableRow>
                    <StyledTableCell colSpan={infoColSpan}>
                      <Alert severity="info">
                        When using a variable minimum, if the variable value is
                        less than zero, the minimum will be treated as zero.
                        This may cause unexpected behavior, please verify that
                        the variable cannot be less than zero.
                      </Alert>
                    </StyledTableCell>
                  </StyledTableRow>
                )}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
};
