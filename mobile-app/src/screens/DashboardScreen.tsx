import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, Button, ScrollView, StyleSheet, TouchableOpacity, Modal, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuthContext } from '../hooks/AuthContext';
import { useTasks } from '../hooks/useTasks';
import { useHabits } from '../hooks/useHabits';
import { Task } from '../types/task';
import { Habit } from '../types/habit';

const isSameDay = (isoA?: string, isoB?: string): boolean => {
  if (!isoA || !isoB) return false;
  const a = new Date(isoA);
  const b = new Date(isoB);
  return a.toDateString() === b.toDateString();
};

const formatDateForInput = (iso?: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

const parseDateInputToIso = (value: string): string | undefined => {
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  // Accept both picker ISO values and manual YYYY-MM-DD input.
  const direct = new Date(trimmed);
  if (!Number.isNaN(direct.getTime())) {
    return direct.toISOString();
  }

  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!ymd) return undefined;
  const d = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
};

const getStartOfToday = (): Date => {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), today.getDate());
};

const PAGE_SIZE = 5;
const hasNonEmptyText = (value: string): boolean => value.trim().length > 0;

interface PrimaryActionButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
}

const PrimaryActionButton = ({ title, onPress, disabled = false }: PrimaryActionButtonProps): React.JSX.Element => (
  <TouchableOpacity
    onPress={onPress}
    disabled={disabled}
    style={[styles.primaryActionBtn, disabled ? styles.primaryActionBtnDisabled : styles.primaryActionBtnEnabled]}
    activeOpacity={0.85}
  >
    <Text style={styles.primaryActionBtnText}>{title}</Text>
  </TouchableOpacity>
);

const DashboardScreen = (): React.JSX.Element => {
  const { logout } = useAuthContext();
  const { data: tasks, isLoading: tasksLoading, createTask, updateTask, removeTask } = useTasks();
  const { data: habits, isLoading: habitsLoading, createHabit, updateHabit, completeHabit, deleteHabit } = useHabits();
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDueDate, setTaskDueDate] = useState(''); // YYYY-MM-DD
  const [habitTitle, setHabitTitle] = useState('');

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editTaskDescription, setEditTaskDescription] = useState('');
  const [editTaskDueDate, setEditTaskDueDate] = useState(''); // YYYY-MM-DD

  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [editHabitTitle, setEditHabitTitle] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [dueDatePickerTarget, setDueDatePickerTarget] = useState<'create' | 'edit' | null>(null);
  const [visibleTaskCount, setVisibleTaskCount] = useState(PAGE_SIZE);
  const [visibleHabitCount, setVisibleHabitCount] = useState(PAGE_SIZE);
  const isTaskTitleValid = hasNonEmptyText(taskTitle);
  const isHabitTitleValid = hasNonEmptyText(habitTitle);
  const isEditTaskTitleValid = hasNonEmptyText(editTaskTitle);
  const isEditHabitTitleValid = hasNonEmptyText(editHabitTitle);

  const allTasks = useMemo(() => tasks ?? [], [tasks]);
  const allHabits = useMemo(() => habits ?? [], [habits]);
  const visibleTasks = useMemo(() => allTasks.slice(0, visibleTaskCount), [allTasks, visibleTaskCount]);
  const visibleHabits = useMemo(() => allHabits.slice(0, visibleHabitCount), [allHabits, visibleHabitCount]);

  const selectedCreateDate = taskDueDate ? new Date(taskDueDate) : getStartOfToday();
  const selectedEditDate = editTaskDueDate ? new Date(editTaskDueDate) : getStartOfToday();

  const handlePickDate = (event: { type: string }, selectedDate?: Date) => {
    if (event.type === 'dismissed' || !selectedDate) {
      setDueDatePickerTarget(null);
      return;
    }

    const selectedStart = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
    const today = getStartOfToday();
    if (selectedStart < today) {
      setActionError('Past due dates are not allowed. Please select today or a future date.');
      setDueDatePickerTarget(null);
      return;
    }

    const isoDate = selectedStart.toISOString();
    if (dueDatePickerTarget === 'create') {
      setTaskDueDate(isoDate);
    } else if (dueDatePickerTarget === 'edit') {
      setEditTaskDueDate(isoDate);
    }
    if (Platform.OS !== 'ios') {
      setDueDatePickerTarget(null);
    }
  };

  const handleCreateTask = async () => {
    setActionError(null);
    const dueDateIso = parseDateInputToIso(taskDueDate);
    if (taskDueDate.trim() && !dueDateIso) {
      setActionError('Please enter due date as YYYY-MM-DD.');
      return;
    }
    try {
      await createTask.mutateAsync({ title: taskTitle, dueDate: dueDateIso });
      setTaskTitle('');
      setTaskDueDate('');
    } catch {
      setActionError('Unable to create task. Please try again.');
    }
  };

  const handleCreateHabit = async () => {
    setActionError(null);
    try {
      await createHabit.mutateAsync({ title: habitTitle });
      setHabitTitle('');
    } catch {
      setActionError('Unable to create habit. Please try again.');
    }
  };

  const toggleComplete = async (task: Task) => {
    setActionError(null);
    try {
      await updateTask.mutateAsync({ id: task._id, updates: { isCompleted: !task.isCompleted } });
    } catch {
      setActionError('Unable to update task status. Please retry.');
    }
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setEditTaskTitle(task.title ?? '');
    setEditTaskDescription(task.description ?? '');
    setEditTaskDueDate(formatDateForInput(task.dueDate));
  };

  const saveTaskEdits = async () => {
    if (!editingTask) return;
    setActionError(null);
    const title = editTaskTitle.trim();
    if (!title) return;
    const dueDateIso = parseDateInputToIso(editTaskDueDate);
    if (editTaskDueDate.trim() && !dueDateIso) {
      setActionError('Please enter due date as YYYY-MM-DD.');
      return;
    }
    try {
      await updateTask.mutateAsync({
        id: editingTask._id,
        updates: {
          title,
          description: editTaskDescription.trim() ? editTaskDescription : undefined,
          dueDate: dueDateIso
        }
      });
      setEditingTask(null);
    } catch {
      setActionError('Unable to update task. Please try again.');
    }
  };

  const openEditHabit = (habit: Habit) => {
    setEditingHabit(habit);
    setEditHabitTitle(habit.title ?? '');
  };

  const saveHabitEdits = async () => {
    if (!editingHabit) return;
    setActionError(null);
    const title = editHabitTitle.trim();
    if (!title) return;
    try {
      await updateHabit.mutateAsync({ id: editingHabit._id, updates: { title } });
      setEditingHabit(null);
    } catch {
      setActionError('Unable to update habit. Please try again.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>Smart Tracker</Text>
        <Button title="Logout" onPress={logout} />
      </View>
      {actionError ? <Text style={styles.error}>{actionError}</Text> : null}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Today's Tasks</Text>
        <View style={styles.formRow}>
          <TextInput value={taskTitle} onChangeText={setTaskTitle} placeholder="New task title" style={styles.input} />
          <PrimaryActionButton title="Add" onPress={handleCreateTask} disabled={!isTaskTitleValid} />
        </View>
        <TouchableOpacity style={styles.datePickerButton} onPress={() => setDueDatePickerTarget('create')}>
          <Text style={styles.datePickerText}>
            {taskDueDate ? `Due date: ${formatDateForInput(taskDueDate)}` : 'Select due date (optional)'}
          </Text>
        </TouchableOpacity>
        {taskDueDate ? (
          <View style={styles.clearDateButton}>
            <Button title="Clear due date" onPress={() => setTaskDueDate('')} />
          </View>
        ) : null}
        {tasksLoading ? <Text>Loading tasks...</Text> : null}
        {visibleTasks.map((task) => (
          <View key={task._id} style={styles.itemRow}>
            <View style={{ flex: 1 }}>
              <TouchableOpacity onPress={() => toggleComplete(task)}>
                <Text style={[styles.itemTitle, task.isCompleted && styles.completed]}>{task.title}</Text>
              </TouchableOpacity>
              <Text style={styles.meta}>Status: {task.isCompleted ? 'Completed' : 'Pending'}</Text>
              {task.dueDate ? <Text style={styles.meta}>Due: {formatDateForInput(task.dueDate)}</Text> : null}
            </View>
            <View style={styles.actionsGroup}>
              <View style={styles.actionBtnWrap}>
                <Button title="Edit" onPress={() => openEditTask(task)} />
              </View>
              <View style={styles.actionBtnWrap}>
                <Button title="Delete" onPress={() => removeTask.mutate(task._id)} />
              </View>
            </View>
          </View>
        ))}
        {visibleTaskCount < allTasks.length ? (
          <View style={styles.showMoreWrap}>
            <Button title="Show More Tasks" onPress={() => setVisibleTaskCount((prev) => prev + PAGE_SIZE)} />
          </View>
        ) : null}
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Habits & Streaks</Text>
        <View style={styles.formRow}>
          <TextInput value={habitTitle} onChangeText={setHabitTitle} placeholder="New habit title" style={styles.input} />
          <PrimaryActionButton title="Add" onPress={handleCreateHabit} disabled={!isHabitTitleValid} />
        </View>
        {habitsLoading ? <Text>Loading habits...</Text> : null}
        {visibleHabits.map((habit) => (
          <View key={habit._id} style={styles.itemRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{habit.title}</Text>
              <Text style={styles.meta}>Streak: {habit.streakCount}</Text>
            </View>
            <View style={styles.actionsGroup}>
              <View style={styles.actionBtnWrap}>
                <Button
                  title={isSameDay(habit.lastCompletedDate, new Date().toISOString()) ? 'Done today' : 'Done'}
                  onPress={() => completeHabit.mutate(habit._id)}
                  disabled={isSameDay(habit.lastCompletedDate, new Date().toISOString())}
                />
              </View>
              <View style={styles.actionBtnWrap}>
                <Button title="Edit" onPress={() => openEditHabit(habit)} />
              </View>
              <View style={styles.actionBtnWrap}>
                <Button title="Delete" onPress={() => deleteHabit.mutate(habit._id)} />
              </View>
            </View>
          </View>
        ))}
        {visibleHabitCount < allHabits.length ? (
          <View style={styles.showMoreWrap}>
            <Button title="Show More Habits" onPress={() => setVisibleHabitCount((prev) => prev + PAGE_SIZE)} />
          </View>
        ) : null}
      </View>

      {/* Task edit modal */}
      <Modal visible={Boolean(editingTask)} transparent animationType="slide" onRequestClose={() => setEditingTask(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Task</Text>
            <TextInput value={editTaskTitle} onChangeText={setEditTaskTitle} placeholder="Title" style={styles.input} />
            <TextInput
              value={editTaskDescription}
              onChangeText={setEditTaskDescription}
              placeholder="Description (optional)"
              style={styles.input}
            />
            <TouchableOpacity style={styles.datePickerButton} onPress={() => setDueDatePickerTarget('edit')}>
              <Text style={styles.datePickerText}>
                {editTaskDueDate ? `Due date: ${formatDateForInput(editTaskDueDate)}` : 'Select due date (optional)'}
              </Text>
            </TouchableOpacity>
            {editTaskDueDate ? (
              <View style={styles.clearDateButton}>
                <Button title="Clear due date" onPress={() => setEditTaskDueDate('')} />
              </View>
            ) : null}
            <View style={styles.modalActions}>
              <Button title="Cancel" onPress={() => setEditingTask(null)} />
              <PrimaryActionButton title="Save" onPress={saveTaskEdits} disabled={!isEditTaskTitleValid} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Habit edit modal */}
      <Modal visible={Boolean(editingHabit)} transparent animationType="slide" onRequestClose={() => setEditingHabit(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Habit</Text>
            <TextInput value={editHabitTitle} onChangeText={setEditHabitTitle} placeholder="Title" style={styles.input} />
            <View style={styles.modalActions}>
              <Button title="Cancel" onPress={() => setEditingHabit(null)} />
              <PrimaryActionButton title="Save" onPress={saveHabitEdits} disabled={!isEditHabitTitleValid} />
            </View>
          </View>
        </View>
      </Modal>

      {dueDatePickerTarget ? (
        <DateTimePicker
          value={dueDatePickerTarget === 'create' ? selectedCreateDate : selectedEditDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          minimumDate={getStartOfToday()}
          onChange={handlePickDate}
        />
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  contentContainer: { padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  title: { fontSize: 28, fontWeight: '700' },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 22, marginBottom: 12, fontWeight: '600' },
  formRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  input: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginRight: 8 },
  itemRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderColor: '#eee' },
  actionsGroup: { marginLeft: 10 },
  actionBtnWrap: { marginBottom: 8 },
  showMoreWrap: { marginTop: 10 },
  datePickerButton: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8
  },
  datePickerText: { color: '#333' },
  clearDateButton: { alignSelf: 'flex-start', marginBottom: 8 },
  itemTitle: { fontSize: 16, fontWeight: '500' },
  completed: { textDecorationLine: 'line-through', color: '#6b7280' },
  meta: { color: '#666', marginTop: 4 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  modalActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  error: { color: '#d32f2f', marginBottom: 10 },
  primaryActionBtn: {
    minWidth: 70,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryActionBtnEnabled: {
    backgroundColor: '#2563eb',
    opacity: 1
  },
  primaryActionBtnDisabled: {
    backgroundColor: '#9ca3af',
    opacity: 0.7
  },
  primaryActionBtnText: {
    color: '#fff',
    fontWeight: '600'
  }
});

export default DashboardScreen;
