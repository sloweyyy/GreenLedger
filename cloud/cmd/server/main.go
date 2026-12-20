package main

import (
	"log"
	"net/http"
	"os"

	"github.com/sloweyyy/GreenLedger/cloud/api"
)

func main() {
	if len(os.Args) > 1 && os.Args[1] == "migrate" {
		if err := api.Migrate(); err != nil {
			log.Fatal(err)
		}
		return
	}
	log.Fatal(http.ListenAndServe("127.0.0.1:5194", http.HandlerFunc(api.Handler)))
}
