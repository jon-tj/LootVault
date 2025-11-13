# Project Evaluation Checklist

The group earn points by completing items from the categories below.
You are not expected to complete all items.
Focus on areas that align with your project goals and interests.

The core deliverables are required.
This means that you must get at least 2 points for each item in this category.

| **Category**                     | **Item**                                | **Max Points** | **Points**       | **Comment**                                                                |
| -------------------------------- | --------------------------------------- | -------------- | ---------------- | -------------------------------------------------------------------------- |
| **Core Deliverables (Required)** |                                         |                |                  |                                                                            |
| Codebase & Organization          | Well-organized project structure        | 5              | 5                | See [GitHub](https://github.com/dat515-2025/Group-4/)                      |
|                                  | Clean, readable code                    | 5              | 5                | See [GitHub](https://github.com/dat515-2025/Group-4/)                      |
|                                  | Use planning tool (e.g., GitHub issues) | 5              | 5                | See [GitHub Projects](https://github.com/orgs/dat515-2025/projects/5)      |
|                                  | Proper version control usage            | 5              | 5                | See [Git commit log](https://github.com/dat515-2025/Group-4/commits/main/) |
|                                  | Complete source code                    | 5              | 5                | See [GitHub](https://github.com/dat515-2025/Group-4/)                      |
| Documentation                    | Comprehensive reproducibility report    | 10             | 8                | See [report](report.md)                                                    |
|                                  | Updated design document                 | 5              | 4                | See [design](../6design/design.md)                                         |
|                                  | Clear build/deployment instructions     | 5              | 5                | See [README](../README.md)                                                 |
|                                  | Troubleshooting guide                   | 5              | 4                | See [README](../README.md)                                                 |
|                                  | Completed self-assessment table         | 5              | 5                |                                                                            |
|                                  | Hour sheets for all members             | 5              | 5                | In report, [hours.csv](../development-logs/hours.csv)                      |
| Presentation Video               | Project demonstration                   | 5              | 5                | [Video](https://www.youtube.com/watch?v=UfBDbnXRj_k)                       |
|                                  | Code walk-through                       | 5              | 5                | Done with limited time                                                     |
|                                  | Deployment showcase                     | 5              | 5                | Done with limited time                                                     |
| **Technical Implementation**     |                                         |                |                  |                                                                            |
| Application Functionality        | Basic functionality works               | 10             | 10               |                                                                            |
|                                  | Advanced features implemented           | 10             | 10               | AI, Stripe, Recommendations                                                |
|                                  | Error handling & robustness             | 10             | 5                | 'No products found', 'Failed to make review' etc                           |
|                                  | User-friendly interface                 | 5              | 5                | Reusable components and global styles for consistency                      |
| Backend & Architecture           | Stateless web server                    | 5              | 5                |                                                                            |
|                                  | Stateful application                    | 10             | 10               | Database works                                                             |
|                                  | Database integration                    | 10             | 10               | Database works                                                             |
|                                  | API design                              | 5              | 5                | See Swagger                                                                |
|                                  | Microservices architecture              | 10             | -                |                                                                            |
| Cloud Integration                | Basic cloud deployment                  | 10             | 10               | Used Google Cloud                                                          |
|                                  | Cloud APIs usage                        | 10             | 9                | HugginFace                                                                 |
|                                  | Serverless components                   | 10             | -                |                                                                            |
|                                  | Advanced cloud services                 | 5              | 5                | Replica set                                                                |
| **DevOps & Deployment**          |                                         |                |                  |                                                                            |
| Containerization                 | Basic Dockerfile                        | 5              | 5                |                                                                            |
|                                  | Optimized Dockerfile                    | 5              | 3                |                                                                            |
|                                  | Docker Compose                          | 5              | 5                |                                                                            |
|                                  | Persistent storage                      | 5              | 5                | Volumes separated sensibly (grafana, prometheus etc)                       |
| Deployment & Scaling             | Manual deployment                       | 5              | 5                | Initial deployment to Google Cloud                                         |
|                                  | Automated deployment                    | 5              | 5                | Google Cloud deployment action on GitHub                                   |
|                                  | Multiple replicas                       | 5              | 5                | Yes                                                                        |
|                                  | Kubernetes deployment                   | 10             | 10               | Kompose for cross-functional docker files                                  |
| **Quality Assurance**            |                                         |                |                  |                                                                            |
| Testing                          | Unit tests                              | 5              | 3                | Written for backend, not frontend                                          |
|                                  | Integration tests                       | 5              | -                |                                                                            |
|                                  | End-to-end tests                        | 5              | 5                | Playwright                                                                 |
|                                  | Performance testing                     | 5              | -                |                                                                            |
| Monitoring & Operations          | Health checks                           | 5              | 3                |                                                                            |
|                                  | Logging                                 | 5              | 5                | Using the ILogger system                                                   |
|                                  | Metrics/Monitoring                      | 5              | 5                | Grafana                                                                    |
| Security                         | HTTPS/TLS                               | 5              | 5                | See [deployed version](https://lootvault.phodra.vip/)                      |
|                                  | Authentication                          | 5              | 5                | Using Bearer tokens with Microsoft Identity                                |
|                                  | Authorization                           | 5              | 5                | Using RBAC with Microsoft Identity                                         |
| **Innovation & Excellence**      |                                         |                |                  |                                                                            |
| Advanced Features and            | AI/ML Integration                       | 10             | 10               | HuggingFace for chatbot                                                    |
| Technical Excellence             | Real-time features                      | 10             | 10               | Redis for product status update syncs                                      |
|                                  | Creative problem solving                | 10             | 5                | Reuse search algorithms for fallback recommendation engine                 |
|                                  | Performance optimization                | 5              | 2                | LinQ queries in backend, using enumerables instead of .ToArray etc         |
|                                  | Exceptional user experience             | 5              | 2                | Get recommended products, advanced search and filter features              |
| **Total**                        |                                         | **255 (320)**  | **[Your Total]** |

Currently assuming a max of all points gives
score = 195 + (documentation + error handling and robustness)
score = 195 + 40 + 10
score = 250
180/250 = 0.72 # 28% margin of error, equal to 3.6 in score on each of these on avrg.

289?

180/289 = 0.62

## Grading Scale

- **Minimum Required: 100 points**
- **Maximum: 200+ points**

| Grade | Points   |
| ----- | -------- |
| A     | 180-200+ |
| B     | 160-179  |
| C     | 140-159  |
| D     | 120-139  |
| E     | 100-119  |
| F     | 0-99     |
