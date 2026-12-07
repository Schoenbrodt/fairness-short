import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import EditNoteIcon from '@mui/icons-material/EditNote'
import { Notes, NotesActions, hasNote } from './Notes'

/**
 * All tasks of a page in one box, placed above the interactive part: a), b), c) with their
 * short label in bold. In workshops learners note on paper, so the notes field (with print
 * and clear) is collapsed behind a button; it starts open when a note already exists.
 * `items` = [{ label, text }]; the letters come from the order.
 */
export function TaskList({ items, noteId, legacyNoteIds = [], rows = 6 }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(() => hasNote(noteId, legacyNoteIds))

  return (
    <Alert severity="info" icon={false} sx={{ my: 2.5, '& .MuiAlert-message': { width: '100%' } }}>
      <AlertTitle>{t('common.tasks')}</AlertTitle>
      <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0 }}>
        {items.map((item, index) => (
          <Typography component="li" variant="body2" key={item.label} sx={{ mb: 1 }}>
            <strong>
              {String.fromCharCode(97 + index)}) {item.label}:
            </strong>{' '}
            {item.text}
          </Typography>
        ))}
      </Box>
      {open ? (
        <>
          <Notes id={noteId} legacyIds={legacyNoteIds} rows={rows} label={t('notes.label')} />
          <NotesActions />
        </>
      ) : (
        <Button
          className="no-print"
          size="small"
          startIcon={<EditNoteIcon />}
          onClick={() => setOpen(true)}
          sx={{ mt: 0.5 }}
        >
          {t('notes.open')}
        </Button>
      )}
    </Alert>
  )
}
