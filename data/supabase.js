import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'

const SUPABASE_URL = 'https://nlbybcjxmchfzjcsjxuf.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5sYnliY2p4bWNoZnpqY3NqeHVmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODczMTUwMzEsImV4cCI6MjEwMjg5MTAzMX0.VurrzUciI3hOZMXjs5dtu7JGduzJzxH-UKPHqWl_Z9c' 
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)