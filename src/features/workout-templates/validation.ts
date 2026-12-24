import { z } from "zod";

const uuidField = (message: string) => z.string().trim().uuid(message);

export const templateIdSchema = z.object({
  templateId: uuidField("Invalid workout."),
});

export const templateNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(80, "Name must be 80 characters or less."),
});

export const templateDescriptionSchema = z.object({
  description: z.string().trim(),
});

export const templateExercisePrescriptionSchema = z.object({
  notes: z.string().trim().max(240, "A note must be 240 characters or less."),
  restTime: z
    .string()
    .trim()
    .min(1, "Rest is required.")
    .max(40, "Rest must be 40 characters or less."),
  setsReps: z
    .string()
    .trim()
    .min(1, "Sets and reps are required.")
    .max(80, "Sets and reps must be 80 characters or less."),
});

export const createTemplateSchema = templateNameSchema;

export const updateTemplateDetailsSchema = templateIdSchema
  .merge(templateNameSchema)
  .merge(templateDescriptionSchema);

export const addTemplateExerciseSchema = templateIdSchema
  .extend({
    exerciseId: uuidField("Choose a valid exercise."),
  })
  .merge(templateExercisePrescriptionSchema);

export const templateExerciseMutationSchema = templateIdSchema.extend({
  templateExerciseId: uuidField("Invalid exercise."),
});

export const updateTemplateExercisePrescriptionSchema =
  templateExerciseMutationSchema.merge(templateExercisePrescriptionSchema);

export const reorderTemplateExercisesSchema = templateIdSchema.extend({
  templateExerciseIds: z
    .array(uuidField("Invalid exercise."))
    .min(1, "Add at least one exercise before reordering.")
    .refine(
      (templateExerciseIds) =>
        new Set(templateExerciseIds).size === templateExerciseIds.length,
      "Provide a valid exercise order.",
    ),
});

export const startTemplateSchema = templateIdSchema;

export const saveWorkoutAsTemplateSchema = templateNameSchema.extend({
  sessionId: uuidField("Invalid workout session."),
});
