import { createSlice } from '@reduxjs/toolkit';

const timeEntrySlice = createSlice({
  name: 'timeEntries',
  initialState: {
    timeEntries: [],
    loading: false,
    error: null,
  },
  reducers: {
    // Placeholder - implement time entry actions here
  },
});

export default timeEntrySlice.reducer; 