import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Collapse from '@mui/material/Collapse'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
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
  // Phones: the tasks start folded to their title, so the controls come into view at once.
  const theme = useTheme()
  const isNarrow = useMediaQuery(theme.breakpoints.down('md'))
  const [showTasks, setShowTasks] = useState(false)
  const expanded = !isNarrow || showTasks

  return (
    <Alert severity="info" icon={false} sx={{ my: 2.5, '& .MuiAlert-message': { width: '100%' } }}>
      <AlertTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: expanded ? 1 : 0 }}>
        {t('common.tasks')}
        {isNarrow && (
          <Button size="small" onClick={() => setShowTasks((v) => !v)} sx={{ minWidth: 0 }}>
            {showTasks ? t('notes.hideTasks') : t('notes.showTasks')}
          </Button>
        )}
      </AlertTitle>
      <Collapse in={expanded}>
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
      </Collapse>
    </Alert>
  )
}
