import { defineDirectusConfig } from "@onderwijsin/nuxt-directus-config/config";
import type { DirectusUserResponse } from "#directus-user";

export default defineDirectusConfig({
  client: {
    auth: {
      enabled: true,
      user: {
        enabled: true,
        fields: ["id", { trainee: ["id"] }, { school: ["name"], trainee: ["name"] }],
        mapper(user) {
          // @ts-expect-error The fields query does not request trainee notes.
          void user.trainee?.notes;
          void (null satisfies typeof user.trainee);
          void (undefined satisfies typeof user.trainee);

          return {
            id: user.id satisfies string | undefined,
            traineeId: user.trainee?.id satisfies number | undefined,
            traineeName: user.trainee?.name satisfies string | null | undefined,
            schoolName: user.school?.name satisfies string | undefined
          };
        }
      }
    }
  }
});

declare const response: DirectusUserResponse;
void (response.traineeId satisfies number | undefined);
void (response.schoolName satisfies string | undefined);
// @ts-expect-error The mapper returns a numeric trainee ID.
void (response.traineeId satisfies string | undefined);
// @ts-expect-error Only the mapper's returned keys are exposed.
void response.trainee;
