import { FileUpload } from '@mui/icons-material';
import { InputAdornment, TextField } from '@mui/material';

const tauri = import.meta.env.VITE_TAURI;

export const TauriFilePicker: React.FC<{
  label: string;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  value?: string;
  error?: boolean;
  helperText?: string;
  onChange: (value: string) => void;
}> = ({ label, size, fullWidth, value, error, helperText, onChange }) => {
  async function pickFile() {
    if (tauri) {
      const { save } = await import('@tauri-apps/plugin-dialog');

      const path = await save({
        defaultPath: 'PathResults.json',
        filters: [
          {
            name: 'Path Results JSON',
            extensions: ['json'],
          },
        ],
      });
      if (path) {
        onChange(path);
      }
    }
  }

  return (
    <TextField
      label={label}
      size={size}
      fullWidth={fullWidth}
      value={value}
      error={error}
      helperText={helperText}
      slotProps={{
        input: tauri
          ? {
              endAdornment: (
                <InputAdornment position="end">
                  <FileUpload />
                </InputAdornment>
              ),
            }
          : {},
      }}
      onClick={() => void pickFile()}
    />
  );
};
