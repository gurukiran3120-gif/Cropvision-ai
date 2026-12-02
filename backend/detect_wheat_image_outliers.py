
@router.post("/detect-outliers")
async def detect_wheat_outliers(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    contents = await file.read(MAX_FILE_SIZE + 1)

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Uploaded image is empty."
        )

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image size must not exceed 10 MB."
        )

    try:
        image, features = extract_image_features(contents)

        model = load_wheat_model()

        input_data = pd.DataFrame(
            [[features[column] for column in FEATURE_COLUMNS]],
            columns=FEATURE_COLUMNS
        )

        prediction = int(model.predict(input_data)[0])
        anomaly_score = float(
            model.decision_function(input_data)[0]
        )

        result = (
            "Unusual visual pattern"
            if prediction == -1
            else "Normal visual pattern"
        )

        # Save uploaded image
        image_id = str(uuid.uuid4())
        filename = f"{image_id}.jpg"
        image_path = UPLOAD_DIR / filename

        if not cv2.imwrite(str(image_path), image):
            raise HTTPException(
                status_code=500,
                detail="Unable to save analyzed image."
            )

        # Save analysis in database
        analysis = CropAnalysis(
            image_name=filename,
            image_path=str(image_path),
            crop_type="Wheat",
            brightness=features["brightness"],
            green_coverage_percent=features["green_coverage_percent"],
            mean_red=features["mean_red"],
            mean_green=features["mean_green"],
            mean_blue=features["mean_blue"],
            ml_model="Isolation Forest",
            anomaly_prediction=result,
            prediction_code=prediction,
            anomaly_score=anomaly_score,
            yield_prediction_status="not_available",
            disease_detection_status="not_available"
        )

        db.add(analysis)
        db.commit()
        db.refresh(analysis)

        return {
            "status": "success",
            "message": "Wheat image analyzed and saved successfully",
            "analysis_id": analysis.id,
            "image_name": filename,
            "image_dimensions": {
                "width": int(image.shape[1]),
                "height": int(image.shape[0])
            },
            "visual_features": features,
            "ml_analysis": {
                "model": "Isolation Forest",
                "prediction": result,
                "prediction_code": prediction,
                "anomaly_score": round(anomaly_score, 4)
            },
            "database_status": "saved",
            "yield_prediction_status": "not_available",
            "disease_detection_status": "not_available"
        }

    except HTTPException:
        db.rollback()
        raise

    except FileNotFoundError as error:
        db.rollback()
        raise HTTPException(
            status_code=503,
            detail=str(error)
        )

    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"ML analysis failed: {str(error)}"
        )
