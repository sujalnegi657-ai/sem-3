
const http = require("http");
const fs = require("fs");
const path = require("path");

let courses = [
    {
        id: 1,
        courseName: "Data Structures",
        courseCode: "CS301",
        department: "CSE-DS"
    },
    {
        id: 2,
        courseName: "FSD",
        courseCode: "CS302",
        department: "CSE-DS"
    },
    {
        id: 3,
        courseName: "OOPS",
        courseCode: "DS301",
        department: "CSE-DS"
    }
];

const server = http.createServer((req, res) => {

    // GET: Display all courses
    if (req.method === "GET" && req.url === "/api/courses") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(courses));
    }

    // POST: Add course
    else if (req.method === "POST" && req.url === "/api/courses") {
        let body = "";

        req.on("data", chunk => {
            body += chunk.toString();
        });

        req.on("end", () => {
            const params = new URLSearchParams(body);

            const newCourse = {
                id: courses.length + 1,
                courseName: params.get("courseName"),
                courseCode: params.get("courseCode"),
                department: params.get("department")
            };

            courses.push(newCourse);

            res.end("Course added successfully");
        });
    }

    // PUT: Update course
    else if (req.method === "PUT" && req.url.startsWith("/api/courses/")) {
        const id = Number(req.url.split("/")[3]);

        let body = "";

        req.on("data", chunk => {
            body += chunk.toString();
        });

        req.on("end", () => {
            const course = courses.find(c => c.id === id);

            if (!course) {
                res.end("Course not found");
                return;
            }

            const params = new URLSearchParams(body);

            course.courseName = params.get("courseName");
            course.courseCode = params.get("courseCode");
            course.department = params.get("department");

            res.end("Course updated successfully");
        });
    }

    // DELETE: Delete course
    else if (req.method === "DELETE" && req.url.startsWith("/api/courses/")) {
        const id = Number(req.url.split("/")[3]);

        const exists = courses.some(c => c.id === id);

        if (!exists) {
            res.end("Course not found");
            return;
        }

        courses = courses.filter(c => c.id !== id);

        res.end("Course deleted successfully");
    }

    // Serve HTML, CSS and JS files
    else {
        let filePath = path.join(
            __dirname,
            "public",
            req.url === "/" ? "index.html" : req.url
        );

        fs.readFile(filePath, (err, data) => {
            if (err) {
                res.writeHead(404);
                res.end("File not found");
                return;
            }

            const ext = path.extname(filePath);

            const types = {
                ".html": "text/html",
                ".css": "text/css",
                ".js": "text/javascript"
            };

            res.writeHead(200, {
                "Content-Type": types[ext] || "text/plain"
            });

            res.end(data);
        });
    }
});

server.listen(3000, () => {
    console.log("Server running on port 3000");
});
