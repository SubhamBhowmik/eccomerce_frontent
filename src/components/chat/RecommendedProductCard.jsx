
import { useState, useEffect } from "react";
import { useHistory } from "react-router-dom";
import productService from "../../api/productService";
import { buildRoute } from "../../constants/app.constants";
import { placeholderImg, formatINR } from "../../utils/helpers";
import styles from "./ShopMindChat.module.css";

export default function RecommendedProductCard({ recommendation }) {
    const history = useHistory();
    const [product, setProduct] = useState(null);

    useEffect(() => {
        let cancelled = false;

        productService
            .getById(recommendation.product_id)
            .then((data) => {
                if (!cancelled) setProduct(data);
            })
            .catch((error) => {
                console.error("Failed to load recommended product:", error);
            });

        return () => {
            cancelled = true;
        };
    }, [recommendation.product_id]);

    const handleViewProduct = () => {
        history.push(buildRoute.product(recommendation.product_id));
    };

    if (!product) {
        return <div className={styles.productCard}>Loading product...</div>;
    }

    return (
        <div className={styles.productCard}>
            <img
                src={product.thumbnail || placeholderImg(200, 200, "No Image")}
                alt={product.name}
                style={{ width: "100%", maxWidth: "160px", objectFit: "contain" }}
                onError={(e) => {
                    e.currentTarget.src = placeholderImg(200, 200, "No Image");
                }}
            />

            <strong>{product.name}</strong>

            <p>{recommendation.reason}</p>

            <strong>{formatINR(product.price)}</strong>

            <button onClick={handleViewProduct}>
                View Product
            </button>
        </div>
    );
}
