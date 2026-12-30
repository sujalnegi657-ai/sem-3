
async function loadCourses() {
    const res = await fetch("/api/courses");
    const courses = await res.text();

    const data = JSON.parse(courses);

    document.getElementById("courseList").innerHTML =
        data.map(c => `
        <tr>
            <td>${c.id}</td>
            <td>${c.courseName}</td>
            <td>${c.courseCode}</td>
            <td>${c.department}</td>
            <td>
                <button onclick="editCourse(${c.id})">Edit</button>
                <button onclick="deleteCourse(${c.id})">Delete</button>
            </td>
        </tr>
    `).join("");
}


// ADD COURSE
async function addCourse() {
    const course = new URLSearchParams();

    course.append("id", document.getElementById("courseId").value);
    course.append("courseName", document.getElementById("courseName").value);
    course.append("courseCode", document.getElementById("courseCode").value);
    course.append("department", document.getElementById("department").value);

    await fetch("/api/courses", {
        method: "POST",
        body: course
    });

    loadCourses();
}


// EDIT COURSE
async function editCourse(id) {
    const courseName = prompt("Enter new course name:");
    if (!courseName) return;

    const courseCode = prompt("Enter new course code:");
    if (!courseCode) return;

    const department = prompt("Enter new department:");
    if (!department) return;

    const course = new URLSearchParams();

    course.append("courseName", courseName);
    course.append("courseCode", courseCode);
    course.append("department", department);

    await fetch("/api/courses/" + id, {
        method: "PUT",
        body: course
    });

    loadCourses();
}


// DELETE COURSE
async function deleteCourse(id) {
    await fetch("/api/courses/" + id, {
        method: "DELETE"
    });

    loadCourses();
}

loadCourses();
