import React, { useState } from 'react';
import { View, Text, TextInput, Button, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuthContext } from '../hooks/AuthContext';
import { useTasks } from '../hooks/useTasks';
import { useHabits } from '../hooks/useHabits';
import { Task } from '../types/task';
import { Habit } from '../types/habit';

const DashboardScreen = (): JSX.Element => {
  const { logout } = useAuthContext();
  const { data: tasks, isLoading: tasksLoading, createTask, updateTask, removeTask } = useTasks();
  const { data: habits, isLoading: habitsLoading, createHabit, completeHabit, deleteHabit } = useHabits();
  const [taskTitle, setTaskTitle] = useState('');
  const [habitTitle, setHabitTitle] = useState('');

  const handleCreateTask = async () => {
    await createTask.mutateAsync({ title: taskTitle });
    setTaskTitle('');
  };

  const handleCreateHabit = async () => {
    await createHabit.mutateAsync({ title: habitTitle });
    setHabitTitle('');
  };

  const toggleComplete = async (task: Task) => {
    await updateTask.mutateAsync({ id: task._id, updates: { isCompleted: !task.isCompleted } });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>Smart Tracker</Text>
        <Button title="Logout" onPress={logout} />
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Today's Tasks</Text>
        <View style={styles.formRow}>
          <TextInput value={taskTitle} onChangeText={setTaskTitle} placeholder="New task title" style={styles.input} />
          <Button title="Add" onPress={handleCreateTask} disabled={!taskTitle.trim()} />
        </View>
        {tasksLoading ? <Text>Loading tasks...</Text> : null}
        {(tasks ?? []).map((task) => (
          <View key={task._id} style={styles.itemRow}>
            <TouchableOpacity onPress={() => toggleComplete(task)}>
              <Text style={[styles.itemTitle, task.isCompleted && styles.completed]}>{task.title}</Text>
            </TouchableOpacity>
            <Button title="Delete" onPress={() => removeTask.mutate(task._id)} />
          </View>
        ))}
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Habits & Streaks</Text>
        <View style={styles.formRow}>
          <TextInput value={habitTitle} onChangeText={setHabitTitle} placeholder="New habit title" style={styles.input} />
          <Button title="Add" onPress={handleCreateHabit} disabled={!habitTitle.trim()} />
        </View>
        {habitsLoading ? <Text>Loading habits...</Text> : null}
        {(habits ?? []).map((habit) => (
          <View key={habit._id} style={styles.itemRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{habit.title}</Text>
              <Text style={styles.meta}>Streak: {habit.streakCount}</Text>
            </View>
            <Button title="Done" onPress={() => completeHabit.mutate(habit._id)} />
            <Button title="Delete" onPress={() => deleteHabit.mutate(habit._id)} />
          </View>
        ))}
      </View>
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
  itemTitle: { fontSize: 16, fontWeight: '500' },
  completed: { textDecorationLine: 'line-through', color: '#6b7280' },
  meta: { color: '#666', marginTop: 4 }
});

export default DashboardScreen;
