package com.tenza.repository;

import com.tenza.dto.OrderTotals;
import com.tenza.entity.OrderEntity;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository
        extends JpaRepository<OrderEntity, Long> {

    @EntityGraph(attributePaths = "items")
    Optional<OrderEntity> findByReceiptToken(String receiptToken);

    @EntityGraph(attributePaths = "items")
    @Query("select o from OrderEntity o where o.orderDateTime >= :from and o.orderDateTime < :to order by o.id desc")
    List<OrderEntity> findPlacedBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("""
            select new com.tenza.dto.OrderTotals(count(o), coalesce(sum(o.subtotal), 0), coalesce(sum(o.taxAmount), 0), coalesce(sum(o.totalPrice), 0))
            from OrderEntity o where o.orderDateTime >= :from and o.orderDateTime < :to""")
    OrderTotals totalsBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query(value = """
            select cast(order_date_time as date) as day, count(*) as orders, sum(subtotal) as sales, sum(tax_amount) as tax
            from orders where order_date_time >= :from and order_date_time < :to
            group by cast(order_date_time as date) order by day""", nativeQuery = true)
    List<Object[]> dailyTotalsBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    // Items are loaded together so a replayed checkout can be returned outside a transaction
    @EntityGraph(attributePaths = "items")
    Optional<OrderEntity> findByIdempotencyKey(String idempotencyKey);
}
