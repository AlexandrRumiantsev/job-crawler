package main

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"

	_ "github.com/lib/pq"
)

var db *sql.DB

type Vacancy struct {
	ID          int    `json:"id"`
	Title       string `json:"title"`
	City        string `json:"city"`
	SalaryFrom  int    `json:"salary_from"`
	Description string `json:"description"`
	Source      string `json:"source"`
}

type VacanciesResponse struct {
	Items []Vacancy `json:"items"`
	Total int       `json:"total"`
}

type ErrorResponse struct {
	Error string `json:"error"`
}

func sendJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func sendError(w http.ResponseWriter, status int, msg string) {
	sendJSON(w, status, ErrorResponse{Error: msg})
}

func handleVacancies(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		sendError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	q := r.URL.Query().Get("query")
	city := r.URL.Query().Get("city")
	sort := r.URL.Query().Get("sort")

	salaryFromStr := r.URL.Query().Get("salary_from")
	var salaryFrom *int
	if salaryFromStr != "" {
		val, err := strconv.Atoi(salaryFromStr)
		if err != nil {
			sendError(w, http.StatusBadRequest, "salary_from must be integer")
			return
		}
		salaryFrom = &val
	}

	if sort == "" {
		sort = "salary_desc"
	}
	if sort != "salary_desc" && sort != "title_asc" {
		sendError(w, http.StatusBadRequest, "sort must be salary_desc or title_asc")
		return
	}

	var whereClauses []string
	var args []any
	argIdx := 1

	if q != "" {
		whereClauses = append(whereClauses, fmt.Sprintf("title ILIKE $%d OR description ILIKE $%d", argIdx, argIdx))
		args = append(args, "%"+q+"%")
		argIdx++
	}

	if city != "" {
		whereClauses = append(whereClauses, fmt.Sprintf("city = $%d", argIdx))
		args = append(args, city)
		argIdx++
	}

	if salaryFrom != nil {
		whereClauses = append(whereClauses, fmt.Sprintf("salary_from >= $%d", argIdx))
		args = append(args, *salaryFrom)
		argIdx++
	}

	var whereSQL string
	if len(whereClauses) > 0 {
		whereSQL = "WHERE " + strings.Join(whereClauses, " AND ")
	}

	orderSQL := "ORDER BY salary_from DESC"
	if sort == "title_asc" {
		orderSQL = "ORDER BY title ASC"
	}

	var total int
	countSQL := "SELECT COUNT(*) FROM vacancies " + whereSQL
	if err := db.QueryRow(countSQL, args...).Scan(&total); err != nil {
		log.Printf("count error: %v", err)
		sendError(w, http.StatusInternalServerError, "internal error")
		return
	}

	querySQL := "SELECT id, title, city, salary_from, description, source FROM vacancies " + whereSQL + " " + orderSQL + " LIMIT 100 OFFSET 0"
	rows, queryErr := db.Query(querySQL, args...)
	if queryErr != nil {
		log.Printf("query error: %v", queryErr)
		sendError(w, http.StatusInternalServerError, "internal error")
		return
	}
	defer rows.Close()

	var items []Vacancy
	for rows.Next() {
		var v Vacancy
		if err := rows.Scan(&v.ID, &v.Title, &v.City, &v.SalaryFrom, &v.Description, &v.Source); err != nil {
			log.Printf("scan error: %v", err)
			continue
		}
		items = append(items, v)
	}

	if items == nil {
		items = []Vacancy{}
	}

	sendJSON(w, http.StatusOK, VacanciesResponse{Items: items, Total: total})
}

func main() {
	databaseURL := os.Getenv("DATABASE_URL")
	if databaseURL == "" {
		databaseURL = "postgres://job-crawler:job-crawler@db:5432/job-crawler?sslmode=disable"
	}

	var err error
	db, err = sql.Open("postgres", databaseURL)
	if err != nil {
		log.Fatalf("open db: %v", err)
	}
	defer db.Close()

	if err := db.Ping(); err != nil {
		log.Printf("db ping failed (will retry on first request): %v", err)
	}

	apiPort := os.Getenv("API_PORT")
	if apiPort == "" {
		apiPort = "8081"
	}

	http.HandleFunc("/api/vacancies", handleVacancies)

	addr := ":" + apiPort
	log.Printf("starting API on %s", addr)
	if err := http.ListenAndServe(addr, nil); err != nil {
		log.Fatalf("listen: %v", err)
	}
}
