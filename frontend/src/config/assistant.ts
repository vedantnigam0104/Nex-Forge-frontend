import type {
  AppSettings,
  AssistantRole,
  ExperienceLevel,
  ResponseStyle,
} from '@/types';

export interface RoleOption {
  id: AssistantRole;
  label: string;
  description: string;
}

/** Must stay in sync with AssistantRole.java on the backend. */
export const ASSISTANT_ROLES: RoleOption[] = [
  {
    id: 'general-developer',
    label: 'General Developer',
    description: 'Programming, architecture, databases, APIs and best practices.',
  },
  {
    id: 'java-tutor',
    label: 'Java Tutor',
    description: 'Core Java, Spring Boot, JPA, DSA and interview preparation.',
  },
  {
    id: 'code-reviewer',
    label: 'Code Reviewer',
    description: 'Finds bugs, performance and security issues in your code.',
  },
  {
    id: 'debugging-assistant',
    label: 'Debugging Assistant',
    description: 'Analyzes stack traces and walks you to the root cause.',
  },
];

export const getRole = (id: AssistantRole): RoleOption =>
  ASSISTANT_ROLES.find((r) => r.id === id) ?? ASSISTANT_ROLES[0];

export const PROGRAMMING_LANGUAGES = [
  'Java',
  'Python',
  'JavaScript',
  'TypeScript',
  'C#',
  'C++',
  'Go',
  'Kotlin',
  'SQL',
];

export const EXPERIENCE_LEVELS: ExperienceLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const RESPONSE_STYLES: { value: ResponseStyle; hint: string }[] = [
  { value: 'Concise', hint: 'Short and to the point' },
  { value: 'Detailed', hint: 'Thorough explanations' },
  { value: 'Step-by-step', hint: 'Walk through each step' },
  { value: 'Code-first', hint: 'Lead with code, explain briefly' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  sendMessageOnEnter: true,
  showTimestamps: true,
  defaultRole: 'general-developer',
  programmingLanguage: 'Java',
  experienceLevel: 'Intermediate',
  responseStyle: 'Concise',
  memoryEnabled: true,
};

export const SUGGESTION_CARDS = [
  {
    icon: 'GraduationCap',
    title: 'Explain a Java concept',
    prompt: 'Explain the difference between HashMap and ConcurrentHashMap with examples.',
  },
  {
    icon: 'Bug',
    title: 'Debug an error',
    prompt: 'What causes a NullPointerException in a Spring Boot service and how do I debug it?',
  },
  {
    icon: 'FileSearch',
    title: 'Code review checklist',
    prompt: 'What should I look for when reviewing a pull request for a Spring Boot REST API?',
  },
  {
    icon: 'Code2',
    title: 'Design an API',
    prompt: 'Design a REST API for a to-do app with Spring Boot, including endpoints and DTOs.',
  },
] as const;
