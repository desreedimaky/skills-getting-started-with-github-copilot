document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      if (!response.ok) {
        throw new Error("Failed to fetch activities");
      }

      const activities = await response.json();
      activitiesList.replaceChildren();

      // Rebuild the dropdown to avoid duplicate options after refreshing.
      activitySelect.replaceChildren();
      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Select an activity";
      activitySelect.appendChild(placeholder);

      Object.entries(activities).forEach(([name, details]) => {
        const participants = Array.isArray(details.participants)
          ? details.participants
          : [];
        const spotsLeft = details.max_participants - participants.length;

        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";
        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
        `;

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";

        const heading = document.createElement("h5");
        heading.textContent = "Participants";
        participantsSection.appendChild(heading);

        const participantsList = document.createElement("ul");
        participantsList.className = "participants-list";

        if (participants.length === 0) {
          const emptyItem = document.createElement("li");
          emptyItem.className = "no-participants";
          emptyItem.textContent = "No participants yet";
          participantsList.appendChild(emptyItem);
        } else {
          participants.forEach((participant) => {
            const item = document.createElement("li");
            item.className = "participant-entry";

            const participantName = document.createElement("span");
            participantName.textContent = participant;

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "participant-delete-button";
            deleteButton.textContent = "🗑";
            deleteButton.setAttribute(
              "aria-label",
              `Unregister ${participant} from ${name}`
            );

            deleteButton.addEventListener("click", async () => {
              deleteButton.disabled = true;

              try {
                const deleteResponse = await fetch(
                  `/activities/${encodeURIComponent(name)}/signup?email=${encodeURIComponent(participant)}`,
                  { method: "DELETE" }
                );

                if (!deleteResponse.ok) {
                  throw new Error("Unregister request failed");
                }

                await fetchActivities();
              } catch (error) {
                console.error("Error unregistering participant:", error);
                deleteButton.disabled = false;
              }
            });

            item.append(participantName, deleteButton);
            participantsList.appendChild(item);
          });
        }

        participantsSection.appendChild(participantsList);
        activityCard.appendChild(participantsSection);
        activitiesList.appendChild(activityCard);

        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.textContent =
        "Failed to load activities. Please try again later.";
      console.error("Error fetching activities:", error);
    }
  }

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = activitySelect.value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        { method: "POST" }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");
      setTimeout(() => messageDiv.classList.add("hidden"), 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  fetchActivities();
});