package main

import (
	"log"
	"net/http"
	"os"
	"time"

	"github.com/sloweyyy/GreenLedger/cloud/api"
)

func main() {
	if len(os.Args) > 1 && os.Args[1] == "migrate" {
		if err := api.Migrate(); err != nil {
			log.Fatal(err)
		}
		return
	}
	server := &http.Server{
		Addr:              "127.0.0.1:5194",
		Handler:           http.HandlerFunc(api.Handler),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	log.Fatal(server.ListenAndServe())
}
