# Weekly Quiz Content

This directory contains the weekly quiz content files for DailyQuizzes. Each week's content is stored in a separate YAML file.

## File Naming Convention

Files should be named using the format: `week-YYYY-MM-DD.yaml`

Where `YYYY-MM-DD` represents the **Monday** of the week the quizzes are for.

Examples:
- `week-2024-01-08.yaml` (for the week starting Monday, January 8, 2024)
- `week-2024-01-15.yaml` (for the week starting Monday, January 15, 2024)

## File Format

Each YAML file must contain:

1. **week_of**: The Monday date for the week (YYYY-MM-DD format)
2. **quizzes**: Object containing all 5 subjects with their topics and questions

### Required Subjects

Each file must include all 5 subjects:
- `math`: Mathematics questions
- `science`: Science questions  
- `english`: English/Language Arts questions
- `history`: History/Social Studies questions
- `test`: SAT/ACT test prep questions

### Question Format

Each question must have:
- `q`: The question text (string)
- `answers`: Array of 4 answer choices (array of strings)
- `correct`: Index of the correct answer (0-3, where 0 = first answer)

### Minimum Requirements

- Each topic must have **at least 5 questions**
- All questions must have exactly 4 answer choices
- The `correct` index must be valid (0-3)

## Loading Content

To load weekly content into the system:

1. Create or update the YAML file for the target week
2. Call the content refresh endpoint:

```bash
POST /api/tasks/refresh-content
Content-Type: application/json

{
  "secret": "your-cron-secret",
  "week_of": "2024-01-08"
}
